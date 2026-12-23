// Adds each order to this sheet, then emails you and the customer. Also sends
// card alerts and receipts for the booking function.
// Setup steps are in supabase/README.md. Script properties needed: SECRET, OWNER_EMAIL.
const BUSINESS_NAME = 'Springfield Mobile Laundry Services';
const COLUMNS = ['id', 'created_at', 'pickup_date', 'dropoff_date', 'name', 'email',
  'phone', 'address', 'bags', 'extras', 'notes', 'total_dollars', 'owner_emailed', 'customer_emailed'];

function doPost(e) {
  const { secret, order, message } = JSON.parse(e.postData.contents);
  const settings = PropertiesService.getScriptProperties().getProperties();
  if (!settings.SECRET || secret !== settings.SECRET) return ContentService.createTextOutput('wrong secret');
  if (!settings.OWNER_EMAIL) return ContentService.createTextOutput('OWNER_EMAIL is not set');

  if (message) {
    MailApp.sendEmail({ name: BUSINESS_NAME, to: settings.OWNER_EMAIL, replyTo: settings.OWNER_EMAIL, ...message });
    return ContentService.createTextOutput('ok');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    const row = findOrAddRow(sheet, order);

    // Each email is marked in the sheet once sent, so a retry can't send it twice.
    sendOnce(sheet, row, 'owner_emailed', {
      to: settings.OWNER_EMAIL,
      replyTo: order.email,
      subject: `New order #${order.id}: pickup ${formatDay(order.pickup_date)}`,
      body: orderSummary(order),
    });
    sendOnce(sheet, row, 'customer_emailed', {
      to: order.email,
      replyTo: settings.OWNER_EMAIL,
      subject: `Your laundry pickup is booked (order #${order.id})`,
      body: `Thanks for booking with ${BUSINESS_NAME}!\n\n${orderSummary(order)}\n\n` +
        "You haven't been charged yet. We'll place a hold on your card the day before pickup and " +
        'charge it after drop-off. Need to cancel or change something? Just reply to this email.',
    });
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('ok');
}

function findOrAddRow(sheet, order) {
  if (sheet.getLastRow() === 0) sheet.appendRow(COLUMNS);
  const ids = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().flat().map(String);
  const index = ids.indexOf(String(order.id));
  if (index !== -1) return index + 1;

  sheet.appendRow(COLUMNS.map((name) => toCell(order[name])));
  return sheet.getLastRow();
}

function sendOnce(sheet, row, column, message) {
  const cell = sheet.getRange(row, COLUMNS.indexOf(column) + 1);
  if (cell.getValue()) return;
  MailApp.sendEmail({ name: BUSINESS_NAME, ...message });
  cell.setValue(new Date());
  SpreadsheetApp.flush();
}

function orderSummary(order) {
  return [
    `Order #${order.id}`,
    `Pickup: ${formatDay(order.pickup_date)} (bags out before 8 AM)`,
    `Drop-off: ${formatDay(order.dropoff_date)}`,
    `Bags: ${order.bags}`,
    `Extras: ${order.extras.join(', ') || 'None'}`,
    `Total: $${order.total_dollars}`,
    '',
    `Name: ${order.name}`,
    `Email: ${order.email}`,
    `Phone: ${order.phone}`,
    `Address: ${order.address}`,
    `Notes: ${order.notes || 'None'}`,
  ].join('\n');
}

// "2026-12-24" -> "Thursday, December 24"
function formatDay(day) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date)
    .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

// Customers type some of this, so don't let Sheets run it as a formula.
function toCell(value) {
  const text = Array.isArray(value) ? value.join(', ') : value ?? '';
  return typeof text === 'string' && /^[=+\-@]/.test(text) ? "'" + text : text;
}
