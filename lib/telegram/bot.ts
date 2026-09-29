import {
  addAdmin,
  claimOwner,
  countAdmins,
  countLeads,
  createInvite,
  getAdmin,
  getLatestLeadByTgId,
  getLead,
  leadStats,
  linkLeadTelegram,
  listAdmins,
  listLeads,
  removeAdmin,
  setAdminNotify,
  setLeadStatus,
  redeemInvite,
  type Admin,
  type Lead,
  type LeadStatus,
} from "@/lib/db";
import {
  answerCallback,
  copyMessage,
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
  tgLink,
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
// Уведомления, которые вызывает сайт

/** Новая заявка с сайта уходит всем админам с включёнными уведомлениями. */
export async function notifyNewLead(leadId: number) {
  const lead = getLead(leadId);
  if (!lead) return;
  const admins = listAdmins().filter((a) => a.notify);
  if (!admins.length) log(`заявка №${leadId}: пока нет администраторов, отправлять некому`);
  for (const a of admins) {
    try {
      await sendMessage(a.tg_id, `🔔 <b>Новая заявка</b>\n\n${leadCard(lead)}`, leadKeyboard(lead));
    } catch (e) {
      log(`не удалось отправить заявку №${leadId} админу ${a.tg_id}:`, (e as Error).message);
    }
  }
}

async function notifyLinked(lead: Lead) {
  const link = tgLink(lead);
  const who = lead.tg_username ? `@${esc(lead.tg_username)}` : esc(lead.tg_name ?? "клиент");
  const kb: Keyboard = [
    ...(link ? [[{ text: "✉️ Написать в Telegram", url: link }]] : []),
    [{ text: `📄 Заявка №${lead.id}`, callback_data: `c:${lead.id}` }],
  ];
  for (const a of listAdmins().filter((x) => x.notify)) {
    await sendMessage(
      a.tg_id,
      `✈️ <b>Клиент подтвердил Telegram</b>\nЗаявка №${lead.id} · ${esc(lead.name)} · ${who}\n\nМожно писать ему в личку.`,
      kb
    ).catch((e) => log("notifyLinked:", (e as Error).message));
  }
}

// ---------------------------------------------------------------------------
// Сообщения

async function onStart(msg: TgMessage, payload: string) {
  const from = msg.from!;
  const chatId = msg.chat.id;
  const name = displayName(from);

  // 1) Клиент пришёл с сайта по ссылке привязки заявки.
  if (payload.startsWith("l_")) {
    const lead = linkLeadTelegram(payload.slice(2), { id: from.id, username: from.username, name });
    if (!lead) {
      await sendMessage(chatId, "Эта ссылка устарела. Заполните анкету на сайте ещё раз, и я передам заявку Ульяне.");
      return;
    }
    await sendMessage(
      chatId,
      `Здравствуйте, ${esc(lead.name)}! Заявка №${lead.id} принята.\n\nУльяна изучит ситуацию и напишет вам здесь, в Telegram, в течение рабочего дня. Если хотите что-то добавить, просто ответьте на это сообщение, я передам.`
    );
    await notifyLinked(lead);
    return;
  }

  // 2) Одноразовое приглашение нового администратора.
  if (payload.startsWith("inv_")) {
    if (getAdmin(from.id)) {
      await showMenu(chatId);
      return;
    }
    if (redeemInvite(payload.slice(4), from.id)) {
      addAdmin({ tg_id: from.id, username: from.username, name, role: "admin" });
      await sendMessage(chatId, "Готово, вы добавлены как администратор. Заявки будут приходить сюда.");
      await showMenu(chatId);
    } else {
      await sendMessage(chatId, "Приглашение уже использовано или недействительно.");
    }
    return;
  }

  // 3) Первый нажавший Start становится владельцем.
  if (countAdmins() === 0) {
    const owner = claimOwner({ tg_id: from.id, username: from.username, name });
    if (owner) {
      log(`владелец: ${name} (${from.id})`);
      await sendMessage(
        chatId,
        `👑 <b>${esc(name)}, вы назначены владельцем бота.</b>\n\nСюда будут приходить все заявки с сайта. Под каждой заявкой есть кнопка, чтобы сразу написать клиенту в личку.\n\nЧужие люди доступа не получат: остальных администраторов вы добавляете сами через «Настройки → Администраторы».`
      );
      await showMenu(chatId);
      return;
    }
  }

  // 4) Обычный вход администратора или посторонний.
  if (getAdmin(from.id)) {
    await showMenu(chatId);
    return;
  }
  await sendMessage(
    chatId,
    "Здравствуйте! Это бот приёма заявок юриста Ульяны. Оставить заявку можно на сайте: после отправки анкеты появится кнопка для связи здесь."
  );
}

async function onMessage(msg: TgMessage) {
  const from = msg.from;
  if (!from || from.is_bot || msg.chat.type !== "private") return;
  const text = msg.text?.trim() ?? "";

  if (text.startsWith("/start")) {
    await onStart(msg, text.split(/\s+/)[1] ?? "");
    return;
  }

  const admin = getAdmin(from.id);
  if (admin) {
    if (text.startsWith("/leads")) {
      const { text: t, kb } = listScreen("a", 0);
      await sendMessage(msg.chat.id, t, kb);
    } else if (text.startsWith("/stats")) {
      await sendMessage(msg.chat.id, statsText(leadStats()), [[{ text: "🏠 Меню", callback_data: "m" }]]);
    } else {
      await showMenu(msg.chat.id);
    }
    return;
  }

  // Сообщение от клиента: пересылаем админам.
  const lead = getLatestLeadByTgId(from.id);
  if (!lead) {
    await sendMessage(msg.chat.id, "Чтобы оставить заявку, заполните анкету на сайте. Я сразу передам её Ульяне.");
    return;
  }
  const link = tgLink(lead);
  const kb: Keyboard = [
    ...(link ? [[{ text: "✉️ Ответить в Telegram", url: link }]] : []),
    [{ text: `📄 Заявка №${lead.id}`, callback_data: `c:${lead.id}` }],
  ];
  for (const a of listAdmins().filter((x) => x.notify)) {
    const head = `💬 <b>Сообщение от ${esc(lead.name)}</b>${from.username ? ` (@${esc(from.username)})` : ""}, заявка №${lead.id}`;
    try {
      if (text) await sendMessage(a.tg_id, `${head}\n<blockquote>${esc(text)}</blockquote>`, kb);
      else {
        await sendMessage(a.tg_id, head, kb);
        await copyMessage(a.tg_id, msg.chat.id, msg.message_id);
      }
    } catch (e) {
      log("relay:", (e as Error).message);
    }
  }
  await sendMessage(msg.chat.id, "Передал Ульяне ✅");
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

export type { Admin };
