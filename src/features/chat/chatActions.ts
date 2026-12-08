import type {
  ChatContactFormAction,
  ChatFlowchartAction,
  ChatInputAction,
} from '@/contextapis/ChatContext';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function readContact(value: unknown): string | null {
  return readText(value) || null;
}

export function getInputAction(action: unknown): ChatInputAction | null {
  if (
    !isRecord(action) ||
    action?.type !== 'input' ||
    !Array.isArray(action.fields) ||
    action.fields.length === 0 ||
    !action.fields.every(
      (field) =>
        field !== null &&
        typeof field === 'object' &&
        typeof field.name === 'string' &&
        typeof field.label === 'string' &&
        typeof field.placeholder === 'string',
    )
  ) {
    return null;
  }
  return { type: 'input', fields: action.fields };
}

export function getContactFormAction(action: unknown): ChatContactFormAction | null {
  if (!isRecord(action) || action.type !== 'contact_form') {
    return null;
  }
  const contacts = isRecord(action.contacts) ? action.contacts : {};
  const email = readText(action.email) || readContact(contacts.email) || '';
  const domain = readText(action.domain) || email.split('@')[1] || '';
  return {
    ...action,
    type: 'contact_form',
    company: readText(action.company) || domain || 'Firma',
    domain,
    email,
    subject: readText(action.subject) || 'İletişim Talebi',
    body: typeof action.body === 'string' ? action.body : '',
    contacts: {
      web: readContact(contacts.web),
      phone: readContact(contacts.phone),
      whatsapp: readContact(contacts.whatsapp),
      email: readContact(contacts.email) || email || null,
    },
  };
}

export function getFlowchartAction(action: unknown): ChatFlowchartAction | null {
  if (!isRecord(action) || action.type !== 'flowchart' || !Array.isArray(action.steps)) {
    return null;
  }

  const steps: ChatFlowchartAction['steps'] = [];
  for (const step of action.steps) {
    if (!isRecord(step) || !readText(step.title)) {
      return null;
    }
    steps.push({
      title: readText(step.title),
      description: typeof step.description === 'string' ? step.description.trim() : '',
    });
  }
  if (!steps.length) {
    return null;
  }

  return {
    ...action,
    type: 'flowchart',
    title: readText(action.title) || 'İzlenecek Adımlar',
    steps,
  };
}
