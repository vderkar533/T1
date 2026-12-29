export function getApiBaseUrl() {
  return (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
}

export function getTicketAttachmentUrl(fileName) {
  return `${getApiBaseUrl()}/uploads/tickets/${encodeURIComponent(fileName)}`;
}
