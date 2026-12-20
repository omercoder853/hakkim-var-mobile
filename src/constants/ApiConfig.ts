export const BASE_URL = 'https://entegre-proje-backend.onrender.com/api/v1'

export const ENDPOINTS = {
    register: "/auth/register",
    login: "/auth/login",
    refresh : "/auth/refresh",
    barcode : "/products/analyze",
    chats : "/chat/chats",
    sendMessage : "/chat/message",
    messages : (chat_id:string) => `/chat/chats/${chat_id}/messages`,
    attachments : (chat_id:string) => `/chat/chats/${chat_id}/attachments`,
    deleteChat : (chat_id:string) => `/chat/chats/${chat_id}`,
    providers : "/chat/providers"
}