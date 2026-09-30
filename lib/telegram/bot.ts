import {
  addAdmin,
  claimOwner,
  countAdmins,
  countLeads,
  createInvite,
  getAdmin,
  getLead,
  leadStats,
  listAdmins,
  listLeads,
  markNotified,
  pendingNotifications,
  redeemInvite,
  removeAdmin,
  setAdminNotify,
  setLeadStatus,
  type LeadStatus,
} from "@/lib/db";
import {
  answerCallback,
  editOrSend,
  getBotUsername,
  sendMessage,
  type Keyboard,
  type TgCallbackQuery,
  type TgMessage,
  type TgUpdate,
  type TgUser,
} from "./api";
import {
  FILTERS,
  PAGE_SIZE,
  adminsKeyboard,
  adminsText,
  esc,
  filterToStatus,
  leadCard,
  leadKeyboard,
  listKeyboard,
  listText,
  menuKeyboard,
  menuText,
  settingsKeyboard,
  settingsText,
  statsText,
  type Filter,
} from "./format";

const log = (...a: unknown[]) => console.log("[bot]", ...a);
const displayName = (u: TgUser) => [u.first_name, u.last_name].filter(Boolean).join(" ");

// ---------------------------------------------------------------------------
// Экраны админки

function menuScreen(): { text: string; kb: Keyboard } {
  const s = { new: countLeads("new"), work: countLeads("work"), total: countLeads() };
  return { text: menuText(s), kb: menuKeyboard(s.new) };
}

function listScreen(filter: Filter, page: number): { text: string; kb: Keyboard } {
  const status = filterToStatus(filter);
  const total = countLeads(status);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const p = Math.min(Math.max(0, page), pages - 1);
  const leads = listLeads({ status, limit: PAGE_SIZE, offset: p * PAGE_SIZE });
  return { text: listText(filter, p, pages, total), kb: listKeyboard(leads, filter, p, pages) };
}

async function showMenu(chatId: number, messageId?: number) {
  const { text, kb } = menuScreen();
  await editOrSend(chatId, messageId, text, kb);
}

// ---------------------------------------------------------------------------
// Уведомления о новых заявках

/**
 * Доставляет заявкам недостающие уведомления. Вызывается сразу после отправки анкеты
 * и по таймеру, поэтому заявка не потеряется, даже если Telegram был недоступен
 * или администратор нажал Start уже после заявки.
 */
let sweeping = false;
export async function deliverPending() {
  if (sweeping) return;
  sweeping = true;
  try {
    for (const { lead_id, tg_id } of pendingNotifications()) {
      const lead = getLead(lead_id);
      if (!lead) continue;
      try {
        await sendMessage(
          tg_id,
          `🎉 <b>Поздравляем, у вас новая заявка!</b>\n\n${leadCard(lead)}`,
          leadKeyboard(lead)
        );
        markNotified(lead_id, tg_id);
        log(`заявка №${lead_id} доставлена админу ${tg_id}`);
      } catch (e) {
        const msg = (e as Error).message;
        // Админ заблокировал бота или удалил чат: повторять бессмысленно.
        if (/blocked|deactivated|chat not found/i.test(msg)) markNotified(lead_id, tg_id);
        log(`заявка №${lead_id}: не доставлена админу ${tg_id} (${msg}), повторю позже`);
        break; // сеть или Telegram недоступны, дождёмся следующего прохода
      }
    }
  } finally {
    sweeping = false;
  }
}

// ---------------------------------------------------------------------------
// Сообщения

async function onStart(msg: TgMessage, payload: string) {
  const from = msg.from!;
  const chatId = msg.chat.id;
  const name = displayName(from);

  // 1) Одноразовое приглашение нового администратора.
  if (payload.startsWith("inv_")) {
    if (getAdmin(from.id)) {
      await showMenu(chatId);
      return;
    }
    if (redeemInvite(payload.slice(4), from.id)) {
      addAdmin({ tg_id: from.id, username: from.username, name, role: "admin" });
      await sendMessage(chatId, "Готово, вы добавлены как администратор. Новые заявки будут приходить сюда.");
      await showMenu(chatId);
    } else {
      await sendMessage(chatId, "Приглашение уже использовано или недействительно.");
    }
    return;
  }

  // 2) Первый нажавший Start становится владельцем.
  if (countAdmins() === 0) {
    const owner = claimOwner({ tg_id: from.id, username: from.username, name });
    if (owner) {
      log(`владелец: ${name} (${from.id})`);
      await sendMessage(
        chatId,
        `👑 <b>${esc(name)}, вы назначены владельцем бота.</b>\n\nСюда будут приходить все заявки с сайта, а под каждой будет кнопка, чтобы сразу написать клиенту в Telegram.\n\nОстальных администраторов вы добавляете сами: «Настройки → Администраторы».`
      );
      await showMenu(chatId);
      void deliverPending(); // заявки, пришедшие до первого Start
      return;
    }
  }

  // 3) Обычный вход администратора или посторонний.
  if (getAdmin(from.id)) {
    await showMenu(chatId);
    return;
  }
  await sendMessage(chatId, "Это служебный бот приёма заявок юриста Ульяны. Оставить заявку можно на сайте.");
}

async function onMessage(msg: TgMessage) {
  const from = msg.from;
  if (!from || from.is_bot || msg.chat.type !== "private") return;
  const text = msg.text?.trim() ?? "";

  if (text.startsWith("/start")) {
    await onStart(msg, text.split(/\s+/)[1] ?? "");
    return;
  }

  if (!getAdmin(from.id)) {
    await sendMessage(msg.chat.id, "Это служебный бот приёма заявок юриста Ульяны. Оставить заявку можно на сайте.");
    return;
  }
  if (text.startsWith("/leads")) {
    const { text: t, kb } = listScreen("a", 0);
    await sendMessage(msg.chat.id, t, kb);
  } else if (text.startsWith("/stats")) {
    await sendMessage(msg.chat.id, statsText(leadStats()), [[{ text: "🏠 Меню", callback_data: "m" }]]);
  } else {
    await showMenu(msg.chat.id);
  }
}

// ---------------------------------------------------------------------------
// Нажатия на кнопки

async function onCallback(cb: TgCallbackQuery) {
  const chatId = cb.message?.chat.id;
  const messageId = cb.message?.message_id;
  const admin = getAdmin(cb.from.id);
  if (!chatId || !admin) {
    await answerCallback(cb.id, "Нет доступа", true);
    return;
  }
  const data = cb.data ?? "";
  const [cmd, a, b] = data.split(":");
  let toast: string | undefined;

  switch (cmd) {
    case "m":
      await showMenu(chatId, messageId);
      break;

    case "L": {
      const filter = (FILTERS as readonly string[]).includes(a) ? (a as Filter) : "a";
      const { text, kb } = listScreen(filter, Number(b) || 0);
      await editOrSend(chatId, messageId, text, kb);
      break;
    }

    case "c": {
      const lead = getLead(Number(a));
      if (!lead) toast = "Заявка не найдена";
      else await editOrSend(chatId, messageId, leadCard(lead), leadKeyboard(lead));
      break;
    }

    case "s": {
      const lead = getLead(Number(a));
      if (!lead || !["new", "work", "done", "spam"].includes(b)) {
        toast = "Заявка не найдена";
        break;
      }
      setLeadStatus(lead.id, b as LeadStatus);
      const fresh = getLead(lead.id)!;
      await editOrSend(chatId, messageId, leadCard(fresh), leadKeyboard(fresh));
      toast = "Статус обновлён";
      break;
    }

    case "T":
      await editOrSend(chatId, messageId, statsText(leadStats()), [[{ text: "🏠 Меню", callback_data: "m" }]]);
      break;

    case "S":
      await editOrSend(chatId, messageId, settingsText(admin), settingsKeyboard(admin));
      break;

    case "N": {
      setAdminNotify(admin.tg_id, !admin.notify);
      const fresh = getAdmin(admin.tg_id)!;
      await editOrSend(chatId, messageId, settingsText(fresh), settingsKeyboard(fresh));
      toast = fresh.notify ? "Уведомления включены" : "Уведомления выключены";
      break;
    }

    case "A": {
      if (admin.role !== "owner") {
        toast = "Только владелец";
        break;
      }
      const admins = listAdmins();
      await editOrSend(chatId, messageId, adminsText(admins), adminsKeyboard(admins));
      break;
    }

    case "I": {
      if (admin.role !== "owner") {
        toast = "Только владелец";
        break;
      }
      const bot = await getBotUsername();
      const code = createInvite(admin.tg_id);
      const url = bot ? `https://t.me/${bot}?start=inv_${code}` : `(имя бота неизвестно) inv_${code}`;
      await editOrSend(
        chatId,
        messageId,
        `<b>Ссылка-приглашение</b>\n\nПерешлите её человеку. Ссылка одноразовая: после первого входа перестанет работать.\n\n${esc(url)}`,
        [[{ text: "◀️ Назад", callback_data: "A" }]]
      );
      break;
    }

    case "R": {
      if (admin.role !== "owner") {
        toast = "Только владелец";
        break;
      }
      removeAdmin(Number(a));
      const admins = listAdmins();
      await editOrSend(chatId, messageId, adminsText(admins), adminsKeyboard(admins));
      toast = "Администратор удалён";
      break;
    }

    default:
      break; // "x" и прочие безымянные кнопки
  }
  await answerCallback(cb.id, toast);
}

export async function handleUpdate(u: TgUpdate) {
  try {
    if (u.message) await onMessage(u.message);
    else if (u.callback_query) await onCallback(u.callback_query);
  } catch (e) {
    log("ошибка обработки апдейта", u.update_id, (e as Error).message);
  }
}
