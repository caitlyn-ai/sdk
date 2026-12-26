// smithy-typescript generated code
import type { ExceptionOptionType as __ExceptionOptionType } from "@smithy/core/client";

import { CaitlynServiceException as __BaseException } from "./CaitlynServiceException";
import type { FieldError, VersionTrigger } from "./models_0";

/**
 * The operation, or a member the request used, has passed its sunset day and no longer works:
 * use what its deprecation named instead. Before that day, a call to a deprecated operation, or one
 * that sets a deprecated member of its input, still works, and its response carries `Deprecation`,
 * `Sunset` and `Link` headers that say so.
 * @public
 */
export class GoneError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#GoneError";
  readonly name = "GoneError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<GoneError, __BaseException>) {
    super({
      name: "GoneError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}

/**
 * An unexpected server failure. Not retried by the SDKs.
 * @public
 */
export class InternalError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#InternalError";
  readonly name = "InternalError" as const;
  readonly $fault = "server" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<InternalError, __BaseException>) {
    super({
      name: "InternalError",
      $fault: "server",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}

/**
 * The record does not exist, or the caller may not see it. The two are deliberately the same, so
 * identifiers cannot be probed. An agent that has no live version, because none has been published
 * or chosen yet, answers `NO_LIVE_VERSION` wherever `live` is asked for: name a version instead, or
 * publish one to make it live.
 * @public
 */
export class NotFoundError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#NotFoundError";
  readonly name = "NotFoundError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<NotFoundError, __BaseException>) {
    super({
      name: "NotFoundError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}

/**
 * The caller may not call this operation: it lacks the permission, its credential type may not
 * call it, or the operation is served only on the organisation's primary workspace. Decided before
 * any record is read, except `RUN_AS_REQUIRED`: an agent version that names no role to run as cannot
 * run unattended, which is known once the version is read. A record the caller may not see is 404
 * instead.
 * @public
 */
export class PermissionDeniedError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#PermissionDeniedError";
  readonly name = "PermissionDeniedError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<PermissionDeniedError, __BaseException>) {
    super({
      name: "PermissionDeniedError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}

/**
 * A dependency is briefly unavailable, or the request's audit event could not be recorded; wait for
 * `Retry-After` and try again.
 * @public
 */
export class ServiceUnavailableError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#ServiceUnavailableError";
  readonly name = "ServiceUnavailableError" as const;
  readonly $fault = "server" as const;
  $retryable = {};
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;

  /**
   * Seconds to wait before trying again, from the `Retry-After` header.
   * @public
   */
  retryAfterSeconds?: number | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<ServiceUnavailableError, __BaseException>) {
    super({
      name: "ServiceUnavailableError",
      $fault: "server",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
    this.retryAfterSeconds = opts.retryAfterSeconds;
  }
}

/**
 * Too many requests; wait for `Retry-After` and try again.
 * @public
 */
export class TooManyRequestsError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#TooManyRequestsError";
  readonly name = "TooManyRequestsError" as const;
  readonly $fault = "client" as const;
  $retryable = {
    throttling: true,
  };
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;

  /**
   * Seconds to wait before trying again, from the `Retry-After` header.
   * @public
   */
  retryAfterSeconds?: number | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<TooManyRequestsError, __BaseException>) {
    super({
      name: "TooManyRequestsError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
    this.retryAfterSeconds = opts.retryAfterSeconds;
  }
}

/**
 * No credential was sent, or it is expired or not valid.
 * @public
 */
export class UnauthenticatedError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#UnauthenticatedError";
  readonly name = "UnauthenticatedError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<UnauthenticatedError, __BaseException>) {
    super({
      name: "UnauthenticatedError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}

/**
 * The request is malformed: a member is missing, the wrong type or out of range; it has a member,
 * filter or sort field the operation does not define; a custom filter's value does not fit the
 * field (`INVALID_FILTER_VALUE`); its cursor is not valid for this list; it
 * asks to delete `draft` or `live`, which every agent keeps, or to archive or restore them
 * (`VERSION_NOT_ARCHIVABLE`); an agent configuration would be larger than 256 KiB; or a file is
 * meant for a conversation whose agent takes no attachments. A member a caller may only read is
 * refused with `FIELD_READ_ONLY`; an agent or version that does not exist in the workspace with
 * `AGENT_NOT_FOUND` or `AGENT_VERSION_NOT_FOUND`; and a web origin that is not valid with
 * `ORIGIN_NOT_VALID`.
 * @public
 */
export class ValidationError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#ValidationError";
  readonly name = "ValidationError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<ValidationError, __BaseException>) {
    super({
      name: "ValidationError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}

/**
 * `If-Match` does not match the resource's current ETag: it changed since the caller read it.
 * @public
 */
export class PreconditionFailedError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#PreconditionFailedError";
  readonly name = "PreconditionFailedError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<PreconditionFailedError, __BaseException>) {
    super({
      name: "PreconditionFailedError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}

/**
 * The idempotency key was already used with a different request body; supplied metadata does not
 * fit the knowledge base's field definitions or limits (`METADATA_FIELD_UNDEFINED`,
 * `METADATA_VALUE_INVALID`, `METADATA_FIELD_PASSAGE_SCOPED`, `METADATA_LIMIT_EXCEEDED`), with one
 * entry per field in `errors`; an ingestion batch item gives both or neither of its content's
 * description and a `fetchUrl` (`BATCH_ITEM_CONTENT_AMBIGUOUS`); or the document guardrail refused
 * a file (`CONTENT_REJECTED`); an agent version's workflow has no phase that runs unattended, so
 * an unattended run of it has nothing it can do (`NO_UNATTENDED_PHASE`); a webhook delivery's
 * body, or a trigger being resumed, does not give a start field a value it accepts
 * (`FIELD_VALUE_INVALID`); or a grant of a knowledge base to a role that guests or anonymous
 * visitors use is not safe for them (`RBAC_NOT_GUEST_SAFE`), refused for what the grant is, not
 * for what the caller lacks; or an agent version would need more stored records than one database
 * transaction can write (`VERSION_TOO_LARGE`).
 * @public
 */
export class UnprocessableContentError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#UnprocessableContentError";
  readonly name = "UnprocessableContentError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<UnprocessableContentError, __BaseException>) {
    super({
      name: "UnprocessableContentError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}

/**
 * The resource's state does not allow the request, a unique name is taken, or a request with the
 * same idempotency key is still in progress. An agent version that live points at, or that a share
 * link, a domain or a live avatar uses (`VERSION_IN_USE`), cannot be deleted or archived, and one an
 * unattended run trigger uses cannot be deleted (`VERSION_IN_USE`); one that
 * live history names (`VERSION_IN_HISTORY`) or that has been published (`VERSION_PUBLISHED`) cannot
 * be deleted or edited; an archived version cannot be published until it is restored
 * (`VERSION_ARCHIVED`); and a version that has never been published cannot be archived
 * (`VERSION_NOT_PUBLISHED`). A
 * document still being ingested takes no new version (`DOCUMENT_INGESTION_IN_PROGRESS`), and an
 * ingestion batch with unresolved items cannot start (`INGESTION_BATCH_UNRESOLVED`).
 * `TARGET_IN_USE` refuses a write to a path an ingestion batch has reserved for a new document
 * (CreateDocument, or UpdateDocument renaming or moving a document onto it) while the batch holds
 * the path; once the batch's reservation has lapsed, the path is free and the write goes ahead. It
 * is also an ingestion batch item's failure when the document its plan found changed, or something
 * else took it, before the batch could act on it. `DOCUMENT_INGESTION_IN_PROGRESS` and
 * `TARGET_IN_USE` answers carry `Retry-After`: for `TARGET_IN_USE`, the seconds left on the batch's
 * reservation. A document whose versions are not numbered yet cannot have one deleted by number
 * (`VERSIONS_NOT_NUMBERED`). A trigger that cannot start a run now refuses its delivery, and a change
 * that resumes it, with `TRIGGER_CANNOT_START`: its client was revoked, or the authority it was set up
 * with can no longer start these runs (and the trigger is paused); the detail says which.
 * An unattended run that has been reported `interrupted` but whose server came back and is still
 * writing to it cannot be deleted until it stops (`RUN_STILL_WRITING`).
 * @public
 */
export class ConflictError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#ConflictError";
  readonly name = "ConflictError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;

  /**
   * Seconds to wait before trying again, from the `Retry-After` header. Present on
   * `DOCUMENT_INGESTION_IN_PROGRESS` and `TARGET_IN_USE` answers; a batch item that failed with
   * `TARGET_IN_USE` has none. The SDKs do not retry a 409 on their own.
   * @public
   */
  retryAfterSeconds?: number | undefined;

  /**
   * The unattended run triggers in the caller's workspace that use the version, by ID and title.
   * Present on a `VERSION_IN_USE` answer to DeleteAgentVersion when triggers use the version:
   * delete them, or send `deleteTriggers=true` to delete them with the version.
   * @public
   */
  unattendedRunTriggers?: VersionTrigger[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<ConflictError, __BaseException>) {
    super({
      name: "ConflictError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
    this.retryAfterSeconds = opts.retryAfterSeconds;
    this.unattendedRunTriggers = opts.unattendedRunTriggers;
  }
}

/**
 * The update sent no `If-Match` header; read the resource and send its ETag.
 * @public
 */
export class PreconditionRequiredError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#PreconditionRequiredError";
  readonly name = "PreconditionRequiredError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<PreconditionRequiredError, __BaseException>) {
    super({
      name: "PreconditionRequiredError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}

/**
 * The body, a file or the send `context` is over its documented limit.
 * @public
 */
export class PayloadTooLargeError extends __BaseException {
  public static readonly shapeId: string = "ai.caitlyn.v3#PayloadTooLargeError";
  readonly name = "PayloadTooLargeError" as const;
  readonly $fault = "client" as const;
  /**
   * A stable URI for the code: its page in the public error reference,
   * `https://build.caitlyn.ai/errors/\{code\}`.
   * @public
   */
  type: string;

  /**
   * A short, human-readable summary of the problem, the same for every occurrence of the code.
   * @public
   */
  title: string;

  /**
   * The HTTP status code, repeated from the response.
   * @public
   */
  status: number;

  /**
   * The stable code, for example `NOT_FOUND`. Once shipped a code keeps its meaning and is never
   * renamed; callers match on it.
   * @public
   */
  code: string;

  /**
   * What went wrong in this occurrence, written for the integrator. Never holds stack traces,
   * storage keys or another person's data.
   * @public
   */
  detail?: string | undefined;

  /**
   * The request's identifier, the same value as the `Caitlyn-Request-Id` header. Quote it to
   * support.
   * @public
   */
  requestId: string;

  /**
   * Field-level problems, one per member or parameter at fault. Present when the server names
   * particular members or parameters: on a 400 such as `VALIDATION_FAILED`, `UNKNOWN_FIELD`,
   * `UNKNOWN_FILTER` or `INVALID_FILTER_VALUE`, and on some other statuses, such as 409
   * `ALREADY_EXISTS`, the 422 `METADATA_*` codes, and 410 `RETIRED` when what was retired is a
   * member the request set. A problem with one of these codes can come without it: `ALREADY_EXISTS`
   * for a folder that exists has none.
   * @public
   */
  errors?: FieldError[] | undefined;
  /**
   * @internal
   */
  constructor(opts: __ExceptionOptionType<PayloadTooLargeError, __BaseException>) {
    super({
      name: "PayloadTooLargeError",
      $fault: "client",
      ...opts,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.type = opts.type;
    this.title = opts.title;
    this.status = opts.status;
    this.code = opts.code;
    this.detail = opts.detail;
    this.requestId = opts.requestId;
    this.errors = opts.errors;
  }
}
