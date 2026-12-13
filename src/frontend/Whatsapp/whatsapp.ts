import { Base64Attachment, Message, PlatformType, WhatsAppContact } from '../conversation.js'
import { TemplateInformation } from './template-creation-model.js'

export enum WhatsAppMessageStatus {
  pending = "pending",
  /** Recipient is actively being sent (WhatsApp call in flight). */
  inProcess = "inProcess",
  failed = "failed",
  sent = "sent",
  delivered = "delivered",
  read = "read",
  played = "played",
  standby = "standby",
  optOut = "optOut",
  tooManyRequests = "tooManyRequests",
  scheduled = "scheduled",
  /** Skipped because the same campaign content was already delivered. */
  duplicateMessage = "duplicateMessage",
}

/** Why a voice note has no transcript. Not stored in `transcription`. */
export type TranscriptionUnavailable = 'no_tokens' | 'too_long'

export interface FileMetadata {
  messageId?: string;
  name?: string;
  mime_type: string;
  file_size: number;
  type: AttachmentType;
  url: string;
  participantsIdentifiers: string;

  // Primerly used by AI after it analyzed the image
  description?: string

  /** Voice-note transcript. Pingmee-only; never sent back to WhatsApp. */
  transcription?: string
  /** Set when auto-transcribe could not run. Cleared when a transcript is saved. */
  transcriptionUnavailable?: TranscriptionUnavailable
  /** Epoch ms while a transcript job is running. `0` means it finished or failed. */
  transcriptionPendingAt?: number | null
}

export type WhatsAppAttachmentURL = FileMetadata & {
  sha256: string;
  id: string;
  messaging_product: string;
}

export enum AttachmentType {
  image = 'image',
  document = 'document',
  audio = 'audio',
  video = 'video',
  sticker = 'sticker',
  text = 'text',
  contacts = 'contacts',
  template = 'template',
  location = 'location',
  reaction = 'reaction'
}

export interface GreenAPIMessageContext extends WhatsAppMessageContext {
  extra: {
    type?: string
    text?: string
    caption?: string
    missing?: boolean
  }
}

export interface WhatsAppMessageContext {
  from: string
  id: string
  message?: Message
}

export interface SocialComment {
  commentId: string;
  parentId?: string;
  permalink?: string;
  username?: string
}

export type FacebookComment = SocialComment & {
  postId: string;
}

export type InstagramComment = SocialComment & {
  mediaProductType?: string;
  mediaId?: string
}

export type AdReferral = {
  source_url: string
  source_id: string
  source_type: 'ad' | 'post'
  body: string
  headline: string
  media_type: 'image' | 'video'
  video_url?: string
  image_url?: string
  thumbnail_url: string
  ctwa_clid: string
}

export type AISummary = {
  summary: string,
  issue: string,
  agentActions: string,
  status: string,
  steps: string[],
  tone: string
}

export interface RichContent {
  type: TemplateType
  content: {
    templateInformation?: TemplateInformation
    templateData?: TemplateData
    interactiveButtonData?: InteractiveButtonData
    interactiveListData?: InteractiveListData
    interactiveCarouselData?: InteractiveCarouselData
    referral?: AdReferral
    contacts?: WhatsAppContact[]
    location?: RichContentLocation
    summary?: AISummary
  }
}

export interface TemplateCarouselCardButtonData {
  type: WhatsAppComponentButtonType
  index: number
  text?: string
  payload?: string
}

export interface TemplateCarouselCardData {
  cardIndex: number
  header?: {
    type: WhatsAppHeaderComponentType
    mediaId?: string
    url?: string
  }
  body?: {
    parameters?: string[]
  }
  buttons?: TemplateCarouselCardButtonData[]
}

export interface TemplateData {
  header?: {
    type: WhatsAppHeaderComponentType
    url?: string
    parameters?: string[]
    text?: string
  },
  body: {
    parameters?: string[]
  },
  buttons?: {
    type: WhatsAppComponentButtonType,
    text: string
    /** Index of the button in the template BUTTONS component (required when multiple buttons share a type). */
    index?: number
  }[]
  carousel?: TemplateCarouselCardData[]
}

export type InteractiveButton = {
  buttonTitle: string;
  buttonDescription: string;
}

export type InteractiveSectionButton = {
  sectionTitle: string;
  buttonInSection: {
    buttons: InteractiveButton[]
  }
}

export type InteractiveButtonData = {
  header?: InteractiveHeader
  body: {
    text: string
  }
  footer?: string
  buttons?: InteractiveButton[]
}

export type InteractiveHeader = {
  type: WhatsAppHeaderComponentType,
  text?: string,
  url?: string,
  parameters?: string[]

  s3AttachmentId?: string
}

export interface InteractiveListData {
  title: string
  header?: InteractiveHeader
  body: {
    text: string
  }
  footer?: string
  sections?: InteractiveSectionButton[]
}

/** One card of a non-template WhatsApp media carousel (sent inside the 24-hour window). */
export interface InteractiveCarouselCard {
  header: {
    type: WhatsAppHeaderComponentType.image | WhatsAppHeaderComponentType.video
    url: string
  }
  /** Max 160 characters and 2 line breaks. */
  body?: string
  button: {
    /** Max 20 characters. */
    text: string
    url: string
  }
}

/** 2–10 cards; all cards share the same header type. */
export interface InteractiveCarouselData {
  body: {
    text: string
  }
  cards: InteractiveCarouselCard[]
  /** Website chat: load the next catalog page when the visitor scrolls to the last card. */
  productSearch?: {
    query: string
    nextCursor: string
    language?: string
  }
}

export enum TemplateType {
  interactive = 'interactive',
  template = 'template',

  text = 'text',
  image = 'image',
  document = 'document',
  video = 'video',

  // Not a template
  referral = 'referral',
  contacts = 'contacts',
  location = 'location',
  aiSummary = 'aiSummary'
}

export type RichContentLocation = {
  nameLocation?: string
  address?: string
  latitude: number
  longitude: number
}


export interface FacebookPage {
  id: string
  associatedTo: string
  name: string
}

export enum WhatsAppCoexistenceSyncType {
  contacts = 'smb_app_state_sync',
  history = 'history'
}

/** Meta history webhook error when the business declines chat history sharing. */
export const WHATSAPP_HISTORY_SYNC_DECLINED_ERROR_CODE = 2593109

export type WhatsAppCoexistenceOnboardingStatus =
  | 'in_progress'
  | 'completed'
  | 'history_declined'

export interface WhatsAppCoexistenceStatus {
  phase: number,
  chunk_order: number,
  progress: number,
  syncIds: { [ key: string ]: string }
  errors?: WhatsAppCoexistenceError[]
  /** Terminal/lifecycle status for coexistence history sync UI. */
  status?: WhatsAppCoexistenceOnboardingStatus
}

export interface WhatsAppCoexistenceError {
  code: number;
  title: string;
  message: string;
  error_data: {
    details: string;
  }
}

export interface PhoneNumber {
  id: string
  associatedTo: string
  associatedBusinessId: string // This is the Whatsapp Business Id
  platform_type: string
  display_phone_number: string
  verified_name: string
  type: PlatformType.whatsapp | PlatformType.greenAPI
  /** Last phone-record change (e.g. coexistence disconnect / reconnect). */
  updatedAt?: number
}

/** Business-portfolio messaging limit tier from Graph `whatsapp_business_manager_messaging_limit`. */
export type WhatsAppBusinessMessagingLimitTier =
  | 'TIER_50'
  | 'TIER_250'
  | 'TIER_2K'
  | 'TIER_10K'
  | 'TIER_100K'
  | 'TIER_UNLIMITED'
  | 'UNTIERED'
  // Legacy phone-number `messaging_limit_tier` values still seen in older responses
  | 'TIER_1K'

export const DEFAULT_WHATSAPP_MESSAGING_LIMIT = 250

/**
 * Maps Meta messaging-limit tiers to unique users allowed in a moving 24h window.
 * Returns `null` for unlimited (no cap).
 */
export function whatsappMessagingLimitFromTier(tier?: string | null): number | null {
  switch (tier) {
    case 'TIER_50':
      return 50
    case 'TIER_250':
      return 250
    case 'TIER_1K':
      return 1000
    case 'TIER_2K':
      return 2000
    case 'TIER_10K':
      return 10000
    case 'TIER_100K':
      return 100000
    case 'TIER_UNLIMITED':
      return null
    case 'UNTIERED':
    default:
      return DEFAULT_WHATSAPP_MESSAGING_LIMIT
  }
}

export interface WhatsAppPhoneNumber extends PhoneNumber {
  userExtensionSettingsId: string
  code_verification_status: string
  quality_rating: string
  max_daily_conversations?: number
  /** Portfolio messaging limit tier (request via Graph field `whatsapp_business_manager_messaging_limit`). */
  whatsapp_business_manager_messaging_limit?: WhatsAppBusinessMessagingLimitTier | string
  throughput: {
    "level": string
  },
  webhook_configuration: {
    "application": string
  }
  isCoexistence?: boolean
  coexistenceOnboarding?: WhatsAppCoexistenceStatus
  /** Set when Meta reports the Business app coexistence link is off. Cleared on ACCOUNT_RECONNECTED. */
  coexistenceDisconnected?: boolean
}

export enum GreenAPIStateInstance {
  notAuthorized = "notAuthorized",
  authorized = "authorized",
  restricted = "sleepMode",
  blocked = "blocked",
  unavailable = "starting",
  other = "yellowCard",
  suspended = "suspended"
}

export interface GreenAPIPhoneNumber extends PhoneNumber {
  apiUrl: string
  mediaUrl: string,
  token: string
  stateInstance: GreenAPIStateInstance
  updatedAt: number
}

export interface WhatsAppErrorMessage {
  code: number;
  title: string;
  message: string;
  error_data: {
    details: string;
  };
}

/** Meta accepted the send but the message could not reach the device. */
export const WHATSAPP_UNDELIVERABLE_ERROR_CODE = 131026

export function isWhatsAppUndeliverableError(error: unknown): error is WhatsAppErrorMessage {
  return (
    error != null &&
    typeof error === 'object' &&
    typeof (error as WhatsAppErrorMessage).code === 'number' &&
    (error as WhatsAppErrorMessage).code === WHATSAPP_UNDELIVERABLE_ERROR_CODE
  )
}

/** Count undeliverable outcomes as sent (accepted by Meta), not failed. */
export function resolveWhatsAppDeliveryStatus(
  status: WhatsAppMessageStatus,
  error?: WhatsAppErrorMessage,
): WhatsAppMessageStatus {
  if (status === WhatsAppMessageStatus.failed && error && isWhatsAppUndeliverableError(error)) {
    return WhatsAppMessageStatus.sent
  }
  return status
}

export enum MessageTemplateType {
  whatsapp = 'whatsapp',
  company = 'company',
  private = 'private'
}

export enum TemplateRejectionReason {
  ABUSIVE_CONTENT = 'ABUSIVE_CONTENT',
  INVALID_FORMAT = 'INVALID_FORMAT',
  NONE = 'NONE',
  PROMOTIONAL = 'PROMOTIONAL',
  TAG_CONTENT_MISMATCH = 'TAG_CONTENT_MISMATCH',
  SCAM = 'SCAM'
}

export type ReplyButton = {
  id: string;
  title: string;
};

export type Row = {
  id: string;
  title: string;
  description: string;
};

export type Section = {
  title: string;
  rows: Row[];
};

export enum WhatsAppComponentButtonType {
  reply = "reply",
  url = "url",
  phone_number = "phone_number",
  quick_reply = 'quick_reply',
  copy_code = 'copy_code',
  catalog = 'catalog',
  multi_product = 'mpm',
  requestContactInfo = 'REQUEST_CONTACT_INFO'
}

/** Whether a template URL button uses a fixed URL or a Meta `{{1}}` dynamic suffix. */
export enum WhatsAppTemplateUrlButtonType {
  static = 'static',
  dynamic = 'dynamic',
}

export type Button = {
  type: WhatsAppComponentButtonType;
  text?: string
  reply?: ReplyButton;
  phone_number?: string;
  url?: string;
  example?: string[] | string
};

export type Action = {
  button: string;
  sections: Section[];
};

export enum WhatsAppComponentType {
  header = 'header',
  body = 'body',
  footer = 'footer',
  text = 'text',
  buttons = 'buttons',
  button = 'button',
  carousel = 'carousel',
}

export enum WhatsAppHeaderComponentType {
  none = 'none',
  text = 'text',
  image = 'image',
  video = 'video',
  document = 'document',
  location = 'location',
}

export enum WhatsAppMessageStatusNumber {
  pending,
  sent,
  delivered,
  read,
  played,
  failed,
}

export const getWhatsAppMessageStatusNumber = (status: string): WhatsAppMessageStatusNumber | undefined => {
  switch (status) {
    case WhatsAppMessageStatus.pending:
      return WhatsAppMessageStatusNumber.pending
    case WhatsAppMessageStatus.failed:
      return WhatsAppMessageStatusNumber.failed
    case WhatsAppMessageStatus.sent:
      return WhatsAppMessageStatusNumber.sent
    case WhatsAppMessageStatus.delivered:
      return WhatsAppMessageStatusNumber.delivered
    case WhatsAppMessageStatus.read:
      return WhatsAppMessageStatusNumber.read
  }
}

export type Header = {
  type: "text" | "image";
  text?: string;
  image?: {
    link: string;
  };
};

export type Footer = {
  text: string;
};

export enum SupportedMimeTypes {
  audioAac = "audio/aac",
  audioMp4 = "audio/mp4",
  audioMpeg = "audio/mpeg",
  audioAmr = "audio/amr",
  audioOgg = "audio/ogg",
  audioOpus = "audio/opus",

  applicationPowerpoint = "application/vnd.ms-powerpoint",
  applicationMSWord = "application/msword",
  applicationDocument = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  applicationPresentation = "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  applicationSheet = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  applicationPdf = "application/pdf",
  applicationExcel = "application/vnd.ms-excel",

  textPlain = "text/plain",

  imageJpeg = "image/jpeg",
  imagePng = "image/png",
  imageWebp = "image/webp",

  videoMp4 = "video/mp4",
  video3gpp = "video/3gpp",
  videoQuicktime = 'video/quicktime',

  zip = 'application/zip'
}

import { resolveAttachmentMimeType } from '../attachmentMime.js'

export function attachmentTypeFromInfo(attachmentBase64: Base64Attachment) {
  const fileType = resolveAttachmentMimeType(
    attachmentBase64.fileName,
    attachmentBase64.fileMimeType,
  ).split('/')[ 0 ]
  switch (fileType) {
    case 'application':
      return AttachmentType.document
    case 'video':
      return AttachmentType.video
    case 'audio':
      return AttachmentType.audio
    case 'image':
      return AttachmentType.image
  }
  return AttachmentType.text
}

export interface WhatsappManagerFields {
  about?: string,
  address?: string
  description?: string,
  email?: string,
  profile_picture_url?: string,
  // For image upload
  profile_picture_handle?: string,
  websites?: string[],
  vertical?: string,
  messaging_product: string
}