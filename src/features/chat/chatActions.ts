import type {
  ChatAction,
  ChatCaseStrengthAction,
  ChatCaseStrengthReference,
  ChatCaseStrengthPoint,
  ChatContactFormAction,
  ChatFlowchartAction,
  ChatInputAction,
  ChatPetitionDraftAction,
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

function getCaseStrengthReferences(value: unknown): ChatCaseStrengthReference[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (reference): reference is ChatCaseStrengthReference =>
      isRecord(reference) &&
      typeof reference.attachment_id === 'string' &&
      typeof reference.name === 'string' &&
      typeof reference.url === 'string' &&
      /^https?:\/\//i.test(reference.url),
  );
}

function getCaseStrengthPoints(value: unknown): ChatCaseStrengthPoint[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const points: ChatCaseStrengthPoint[] = [];
  for (const point of value) {
    if (!isRecord(point) || typeof point.description !== 'string') {
      return null;
    }

    points.push({
      description: point.description,
      reference: getCaseStrengthReferences(point.reference),
    });
  }
  return points;
}

export function getCaseStrengthAction(action: unknown): ChatCaseStrengthAction | null {
  if (
    !isRecord(action) ||
    action.type !== 'case_strength' ||
    typeof action.rate !== 'number' ||
    !Number.isFinite(action.rate) ||
    action.rate < 0 ||
    action.rate > 100 ||
    typeof action.explanation !== 'string' ||
    typeof action.recommendations !== 'string'
  ) {
    return null;
  }

  const positives = getCaseStrengthPoints(action.positives);
  const negatives = getCaseStrengthPoints(action.negatives);
  if (!positives || !negatives) {
    return null;
  }

  return {
    type: 'case_strength',
    rate: action.rate,
    explanation: action.explanation,
    positives,
    negatives,
    recommendations: action.recommendations,
  };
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

export function getPetitionDraftAction(action: unknown): ChatPetitionDraftAction | null {
  if (!isRecord(action) || action.type !== 'petition_draft') {
    return null;
  }
  const petitionBody =
    typeof action.petition_body === 'string' ? action.petition_body : '';
  const placeholders = Array.isArray(action.placeholders)
    ? action.placeholders
        .flatMap((placeholder) => {
          if (typeof placeholder === 'string') {
            const key = placeholder.trim();
            return key ? [{ key, label: key }] : [];
          }
          if (isRecord(placeholder)) {
            const key = typeof placeholder.key === 'string' ? placeholder.key.trim() : '';
            const label =
              typeof placeholder.label === 'string' && placeholder.label.trim()
                ? placeholder.label.trim()
                : key;
            return key ? [{ key, label }] : [];
          }
          return [];
        })
    : [];
  const portalUrl = readText(action.portal_url);
  if (!petitionBody && !readText(action.subject)) {
    return null;
  }
  return {
    ...action,
    type: 'petition_draft',
    authority_title: readText(action.authority_title),
    subject: readText(action.subject),
    petition_body: petitionBody,
    placeholders,
    portal_url: portalUrl,
  };
}

export function getChatActions(actionOrActions: unknown): ChatAction[] {
  let actions: unknown = actionOrActions;

  if (typeof actionOrActions === 'string') {
    try {
      actions = JSON.parse(actionOrActions);
    } catch {
      return [];
    }
  }

  if (isRecord(actions)) {
    if (Array.isArray(actions.actions)) {
      actions = actions.actions;
    } else if (actions.type) {
      actions = [actions];
    } else {
      return [];
    }
  }

  if (!Array.isArray(actions)) {
    return [];
  }

  const normalizedActions: ChatAction[] = [];
  for (const action of actions) {
    const inputAction = getInputAction(action);
    if (inputAction) {
      normalizedActions.push(inputAction);
      continue;
    }
    const contactFormAction = getContactFormAction(action);
    if (contactFormAction) {
      normalizedActions.push(contactFormAction);
      continue;
    }
    const flowchartAction = getFlowchartAction(action);
    if (flowchartAction) {
      normalizedActions.push(flowchartAction);
      continue;
    }
    const petitionDraftAction = getPetitionDraftAction(action);
    if (petitionDraftAction) {
      normalizedActions.push(petitionDraftAction);
      continue;
    }
    const caseStrengthAction = getCaseStrengthAction(action);
    if (caseStrengthAction) {
      normalizedActions.push(caseStrengthAction);
    }
  }
  return normalizedActions;
}
