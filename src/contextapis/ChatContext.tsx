import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { File } from 'expo-file-system';

import { ENDPOINTS } from '@/constants/ApiConfig';
import { apiClient, type ApiResponse } from '@/services/ApiClient';

export type ChatSummary = {
  summary: string;
  process: string;
};

export type Chat = {
  id: string;
  user_id: string | null;
  title: string;
  user_summary: ChatSummary | string;
  created_at: string;
  updated_at: string;
};

export type ChatMessage = {
  id: string;
  chat_id: string;
  role: string;
  content: string | ChatAction[];
  actions?: ChatAction[];
  created_at: string;
  sequence: number;
  type?: string;
  attachments: ChatAttachment[];
};

export type ChatAttachment = {
  id: string;
  message_id: string;
  type: 'image';
  url: string;
  mime_type: string;
  file_name: string;
  file_size: number;
  created_at: string;
  name?: string;
  analysis?: {
    id: string;
    model: string;
    result: Record<string, unknown>;
    created_at: string;
  };
};

export type ChatImageInput = {
  uri: string;
  fileName: string;
  mimeType: string;
  fileSize?: number;
};

export type ChatMetrics = {
  provider: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  latency_ms: number;
  status: string;
  error_type: string;
  attempts_count: number;
};

export type ChatActionField = {
  name: string;
  label: string;
  placeholder: string;
};

export type ChatAction = {
  type?: string;
  fields?: ChatActionField[];
  [key: string]: unknown;
};

export type ChatInputAction = ChatAction & {
  type: 'input';
  fields: ChatActionField[];
};

export type ChatContactFormAction = ChatAction & {
  type: 'contact_form';
  company: string;
  domain: string;
  email: string;
  subject: string;
  body: string;
  contacts: {
    web: string | null;
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
  };
};

export type ChatFlowchartStep = {
  title: string;
  description: string;
};

export type ChatFlowchartAction = ChatAction & {
  type: 'flowchart';
  title: string;
  steps: ChatFlowchartStep[];
};

export type ChatPetitionPlaceholder = {
  key: string;
  label: string;
};

export type ChatPetitionDraftAction = ChatAction & {
  type: 'petition_draft';
  authority_title: string;
  subject: string;
  petition_body: string;
  placeholders: ChatPetitionPlaceholder[];
  portal_url: string;
};

export type ChatCaseStrengthReference = {
  attachment_id: string;
  name: string;
  url: string;
};

export type ChatCaseStrengthPoint = {
  description: string;
  reference: ChatCaseStrengthReference[];
};

export type ChatCaseStrengthAction = ChatAction & {
  type: 'case_strength';
  rate: number;
  explanation: string;
  positives: ChatCaseStrengthPoint[];
  negatives: ChatCaseStrengthPoint[];
  recommendations: string;
};

export type SendMessageResponse = {
  success: true;
  response: string;
  summary: string;
  metrics: ChatMetrics;
  chat_id: string;
  actions: ChatAction[];
  attachments?: ChatAttachment[];
};

export type ChatProvider = {
  provider: string;
  total_keys: number;
  active_key_index: number;
  available_models: string[];
  is_available: boolean;
};

export type ChatProvidersResponse = {
  active_provider: string;
  providers: ChatProvider[];
};

type ChatContextValue = {
  chats: Chat[];
  hasFetchedChats: boolean;
  messagesByChatId: Record<string, ChatMessage[]>;
  attachmentsByChatId: Record<string, ChatAttachment[]>;
  providers: ChatProvidersResponse | null;
  fetchChats: () => Promise<Chat[]>;
  sendMessage: (
    message: string,
    chatId?: string,
    image?: ChatImageInput,
  ) => Promise<SendMessageResponse>;
  fetchMessages: (chatId: string) => Promise<ChatMessage[]>;
  fetchAttachments: (chatId: string) => Promise<ChatAttachment[]>;
  deleteChat: (chatId: string) => Promise<void>;
  fetchProviders: () => Promise<ChatProvidersResponse>;
};

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export class ChatRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ChatRequestError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function getChatSummary(value: unknown): ChatSummary {
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      if (isRecord(parsed)) {
        return {
          summary: typeof parsed.summary === 'string' ? parsed.summary : '',
          process: typeof parsed.process === 'string' ? parsed.process : '',
        };
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;
      }
    }

    return { summary: value, process: '' };
  }

  if (isRecord(value)) {
    return {
      summary: typeof value.summary === 'string' ? value.summary : '',
      process: typeof value.process === 'string' ? value.process : '',
    };
  }

  return { summary: '', process: '' };
}

function readSuccessfulPayload<T extends { success: boolean }>(
  result: ApiResponse,
  operation: string,
): T {
  if (!result.ok) {
    const reason = result.error ? `: ${result.error}` : '';
    throw new ChatRequestError(
      `${operation} failed (HTTP ${result.status})${reason}.`,
      result.status,
    );
  }

  if (!isRecord(result.data) || result.data.success !== true) {
    throw new Error(`${operation} returned an unsuccessful response.`);
  }

  return result.data as T;
}

function ensureHttpSuccess(result: ApiResponse, operation: string): void {
  if (!result.ok) {
    const reason = result.error ? `: ${result.error}` : '';
    throw new Error(`${operation} failed (HTTP ${result.status})${reason}.`);
  }
}

export function ChatContextProvider({ children }: { children: ReactNode }) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [hasFetchedChats, setHasFetchedChats] = useState(false);
  const [messagesByChatId, setMessagesByChatId] = useState<Record<string, ChatMessage[]>>({});
  const [attachmentsByChatId, setAttachmentsByChatId] = useState<
    Record<string, ChatAttachment[]>
  >({});
  const [providers, setProviders] = useState<ChatProvidersResponse | null>(null);

  const fetchChats = useCallback(async () => {
    try {
      const result = await apiClient.get(ENDPOINTS.chats);
      const payload = readSuccessfulPayload<{ success: boolean; count: number; chats: Chat[] }>(
        result,
        'Fetching chats',
      );
      if (!Array.isArray(payload.chats)) {
        throw new Error('Fetching chats returned an invalid response.');
      }
      setChats(payload.chats);
      setHasFetchedChats(true);
      console.log('[ChatContext] Chats fetched:', payload.count);
      return payload.chats;
    } catch (error) {
      console.error('[ChatContext] Failed to fetch chats.', error);
      throw error;
    }
  }, []);

  const fetchMessages = useCallback(async (chatId: string) => {
    try {
      const result = await apiClient.get(ENDPOINTS.messages(encodeURIComponent(chatId)));
      const payload = readSuccessfulPayload<{
        success: boolean;
        chat_id: string;
        count: number;
        messages: ChatMessage[];
      }>(result, 'Fetching chat messages');
      if (!Array.isArray(payload.messages)) {
        throw new Error('Fetching chat messages returned an invalid response.');
      }
      setMessagesByChatId((current) => ({
        ...current,
        [payload.chat_id]: payload.messages,
      }));
      console.log('[ChatContext] Messages fetched:', {
        chatId: payload.chat_id,
        count: payload.count,
      });
      return payload.messages;
    } catch (error) {
      console.error('[ChatContext] Failed to fetch chat messages.', error);
      throw error;
    }
  }, []);

  const fetchAttachments = useCallback(async (chatId: string) => {
    try {
      const result = await apiClient.get(ENDPOINTS.attachments(encodeURIComponent(chatId)));
      const payload = readSuccessfulPayload<{
        success: boolean;
        chat_id: string;
        count: number;
        attachments: ChatAttachment[];
      }>(result, 'Fetching chat attachments');
      if (!Array.isArray(payload.attachments)) {
        throw new Error('Fetching chat attachments returned an invalid response.');
      }
      setAttachmentsByChatId((current) => ({
        ...current,
        [payload.chat_id]: payload.attachments,
      }));
      console.log('[ChatContext] Attachments fetched:', {
        chatId: payload.chat_id,
        count: payload.count,
      });
      return payload.attachments;
    } catch (error) {
      console.error('[ChatContext] Failed to fetch chat attachments.', error);
      throw error;
    }
  }, []);

  const sendMessage = useCallback(
    async (message: string, chatId?: string, image?: ChatImageInput) => {
      try {
        let result: ApiResponse;
        if (image) {
          const body = new FormData();
          body.append('message', message);
          if (chatId !== undefined) {
            body.append('chat_id', chatId);
          }
          if (image.uri.startsWith('data:')) {
            const imageResponse = await fetch(image.uri);
            if (!imageResponse.ok) {
              throw new Error('Unable to read the selected image.');
            }
            body.append('image', await imageResponse.blob(), image.fileName);
          } else {
            // Expo's fetch serializes File bytes; it rejects React Native's { uri } FormData parts.
            body.append('image', new File(image.uri));
          }
          result = await apiClient.postMultipart(ENDPOINTS.sendMessage, body);
        } else {
          const body: { message: string; chat_id?: string } = { message };
          if (chatId !== undefined) {
            body.chat_id = chatId;
          }
          result = await apiClient.post(ENDPOINTS.sendMessage, body);
        }

        const payload = readSuccessfulPayload<SendMessageResponse>(result, 'Sending chat message');

        setAttachmentsByChatId((current) => {
          if (!(payload.chat_id in current)) {
            return current;
          }
          const refreshedAttachments = { ...current };
          delete refreshedAttachments[payload.chat_id];
          return refreshedAttachments;
        });
        console.log('[ChatContext] Message sent:', { chatId: payload.chat_id });
        void fetchChats().catch(() => undefined);
        return payload;
      } catch (error) {
        console.error('[ChatContext] Failed to send chat message.', error);
        throw error;
      }
    },
    [fetchChats],
  );

  const deleteChat = useCallback(async (chatId: string) => {
    try {
      const result = await apiClient.delete(ENDPOINTS.deleteChat(encodeURIComponent(chatId)));
      ensureHttpSuccess(result, 'Deleting chat');
      setChats((current) => current.filter((chat) => chat.id !== chatId));
      setMessagesByChatId((current) => {
        const remainingMessages = { ...current };
        delete remainingMessages[chatId];
        return remainingMessages;
      });
      setAttachmentsByChatId((current) => {
        const remainingAttachments = { ...current };
        delete remainingAttachments[chatId];
        return remainingAttachments;
      });
      console.log('[ChatContext] Chat deleted:', { chatId });
    } catch (error) {
      console.error('[ChatContext] Failed to delete chat.', error);
      throw error;
    }
  }, []);

  const fetchProviders = useCallback(async () => {
    try {
      const result = await apiClient.get(ENDPOINTS.providers);
      ensureHttpSuccess(result, 'Fetching chat providers');
      if (!isRecord(result.data) || !Array.isArray(result.data.providers)) {
        throw new Error('Fetching chat providers returned an invalid response.');
      }

      const payload = result.data as ChatProvidersResponse;
      setProviders(payload);
      console.log('[ChatContext] Providers fetched:', {
        activeProvider: payload.active_provider,
        count: payload.providers.length,
      });
      return payload;
    } catch (error) {
      console.error('[ChatContext] Failed to fetch chat providers.', error);
      throw error;
    }
  }, []);

  useEffect(() => {
    void Promise.resolve()
      .then(fetchChats)
      .catch(() => undefined);
  }, [fetchChats]);

  return (
    <ChatContext.Provider
      value={{
        chats,
        hasFetchedChats,
        messagesByChatId,
        attachmentsByChatId,
        providers,
        fetchChats,
        sendMessage,
        fetchMessages,
        fetchAttachments,
        deleteChat,
        fetchProviders,
      }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatContextProvider.');
  }
  return context;
}
