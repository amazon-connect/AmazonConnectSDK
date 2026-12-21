import { ChildConnectionEnabledDownstreamMessage } from "./child-connection-messages";

interface LogAllowList {
  readonly [key: string]: true | LogAllowList;
}

const topicAllowList: LogAllowList = {
  namespace: true,
  key: true,
  parameter: true,
};

const detailsAllowList: LogAllowList = {
  command: true,
  topic: topicAllowList,
  errorDetails: {
    name: true,
    errorKey: true,
    timeoutDuration: true,
    code: true,
    status: true,
    message: true,
    reason: true,
    stack: true,
    contactId: true,
    get details(): LogAllowList {
      return detailsAllowList;
    },
  },
};

const downstreamMessageAllowList: LogAllowList = {
  type: true,
  connectionId: true,
  targetProviderId: true,
  requestId: true,
  namespace: true,
  command: true,
  isError: true,
  errorKey: true,
  reason: true,
  key: true,
  isFatal: true,
  stage: true,
  instanceId: true,
  status: { initialized: true, startTime: true },
  topic: topicAllowList,
  handlerId: true,
  overrideTimeoutMs: true,
  details: detailsAllowList,
  config: { id: true, arn: true, name: true, namespace: true },
  get message(): LogAllowList {
    return downstreamMessageAllowList;
  },
};

/**
 * Copies only allow-listed fields of a downstream message for logging. A key
 * listed with `true` keeps its value; a key listed with a nested list keeps an
 * object value, filtered by that list. Everything else is dropped.
 */
export function sanitizeDownstreamMessage(
  message: ChildConnectionEnabledDownstreamMessage,
): Record<string, unknown> {
  try {
    return pickAllowed(message, downstreamMessageAllowList);
  } catch (error) {
    return {
      messageDetails: "error when sanitizing downstream message",
      errorName: error instanceof Error ? error.name : "UnknownError",
    };
  }
}

function pickAllowed(
  value: object,
  allowList: LogAllowList,
): Record<string, unknown> {
  const picked: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(value)) {
    if (!Object.prototype.hasOwnProperty.call(allowList, key)) continue;

    const rule = allowList[key];
    if (rule === true) {
      picked[key] = field;
    } else if (isNonArrayObject(field)) {
      picked[key] = pickAllowed(field, rule);
    }
  }
  return picked;
}

function isNonArrayObject(value: unknown): value is object {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
