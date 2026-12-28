import {
  AttachmentType,
  FileMetadata, SocialComment,
  RichContent,
  GreenAPIMessageContext,
  WhatsAppMessageContext,
  WhatsAppMessageStatus,
  WhatsAppPhoneNumber, WhatsAppErrorMessage
} from './Whatsapp/whatsapp.js'
import { LoginPlatform } from './login.js'
import { FileInterface } from './file-interface.js'
import { PlanType } from './Payment/Model.js'
import type { PlanPlatformLimits } from './Payment/plan-platform-limits.js'
import { AITranslation } from './AI/Translation.js'
import { WorkflowExecution } from './Automations/workflow.js'
import { SelectablePlatform } from './platforms.js'
import { FilterRule } from './Sorting.js'
import type { ProductUpdate } from './ProductUpdates/Model.js'

export enum FilterOptionType {
  mine = 'mine',
  agentShared = 'agentShared',
  unassigned = 'unassigned',
  unread = 'unread',
  new = 'new',
  all = 'all',
  groups = 'groups'
}

export interface FilterOption {
  type: FilterOptionType,
  title: string,
  count: number,
  isSelected: boolean,
  showAlertIndicator: boolean
  condition: (conversation: Conversation) => boolean
}

export type JwtTokenUse = 'access' | 'refresh'

export type ExtractedUserJWTPayload = {
  user: User
  iat: number;
  exp?: number;
  /** Server-side session id. Present on login, refresh, and websocket tickets. */
  sid?: string
  /** websocket: short-lived connect ticket. invite: agent invite link, no session row. */
  purpose?: 'websocket' | 'invite'
  /**
   * Distinguishes access vs refresh so a refresh JWT cannot authorize as access
   * even if secrets were misconfigured. Omitted on legacy tokens issued before this claim.
   */
  token_use?: JwtTokenUse
  /** Issuer claim; new tokens use `pingmee`. */
  iss?: string
};

export type BaseMessageSchemeKeys = {
  messageId: string,
  createdAt: number
}

export enum MessageType {
  default = "default",
  deleted = 'deleted',
  informative = "informative",
  commentOnPost = "commentOnPost",
  privateReply = "privateReply",
  forward = "forward",
  aiSummary = "aiSummary",
  note = "note"
}

export enum Initiator {
  person = "person",
  bot = "bot",
  campaign = "campaign",
  ai = "ai"
}

export type AgentIdentification = {
  name: string,
  email: string
}

/** Agent who loaded a note (conversation open / history page that included it). */
export type NoteSeenBy = {
  email: string
  /** Unix seconds. */
  seenAt: number
}

/** Agent who liked a note (`type: note` only). */
export type NoteLikedBy = {
  email: string
  /** Unix seconds. */
  likedAt: number
}

export type WhatsAppContact = {
  name: string
  phoneNumbers: {
    phone: string,
    wa_id: string,
  }[]
}

export enum InformativeMessageType {
  conversationStatusSwitched = 'conversationStatusSwitched',
  conversationModeSwitchedAfter24H = 'conversationModeSwitchedAfter24H',
  conversationModeSwitched = 'conversationModeSwitched'
}

/** Email-channel metadata (Gmail / Outlook) when messagePlatform is PlatformType.email. */
export type MessageEmail = {
  subject?: string
  from?: string
  to?: string[]
  cc?: string[]
  bcc?: string[]
  rfcMessageId?: string
  inReplyTo?: string
  references?: string[]
  /** Gmail threadId / Outlook conversationId */
  threadId?: string
  htmlBody?: string
  /** When true, do not attach In-Reply-To / thread from prior conversation messages. */
  forceNewThread?: boolean
}

export type Message = BaseMessageSchemeKeys & {
  sender: string
  receiver: string
  initiator: Initiator
  status: WhatsAppMessageStatus
  updatedAt: number
  participantsIdentifiers: string
  message: string
  type: MessageType
  messagePlatform: PlatformType
  creationPlatform: PlatformType
  associatedTo: string
  associatedToCampaignId?: string
  messageDirection: MessageDirection

  hasReaction?: boolean
  hasAttachment?: boolean

  translation?: AITranslation

  workflowAssociation?: {
    workflowId: string
    nodeId: string
  }

  scheduledAt?: number
  error?: WhatsAppErrorMessage
  agentIdentification?: AgentIdentification
  context?: WhatsAppMessageContext | GreenAPIMessageContext
  comment?: SocialComment
  attachment?: FileMetadata
  attachmentBase64?: Base64Attachment
  reactions?: MessageReaction[]
  richContent?: RichContent

  tempAttachmentFile?: FileInterface

  informativeMessageType?: InformativeMessageType

  // Used to track upload progress
  attachmentUploadProgress?: number

  // When we send a message we create a temp id, then replace it
  // with the real whatsapp id
  temporaryMessageId?: string

  /** Meta quick-reply / interactive button payload (distinct from visible button label in `message`). */
  buttonPayload?: string

  /** Set when the AI sends a company saved message. Used to refuse a repeat. */
  ai?: {
    fromTemplateMessageId?: string
  }

  email?: MessageEmail

  /** Unix seconds when the message text was last confirmed edited. */
  editedAt?: number
  /** Previous text versions after successful edits (oldest first). */
  editHistory?: { text: string, editedAt: number }[]
  /** Optimistic outbound edit waiting for the provider editedMessage webhook. */
  pendingEdit?: { text: string, requestedAt: number }

  /** Agents who have loaded this note (`type: note` only). */
  seenBy?: NoteSeenBy[]

  /** Agents who liked this note (`type: note` only). */
  likedBy?: NoteLikedBy[]
}

export interface MessagesDBScheme {
  phoneNumberId: string
  targetPhoneNumberId: string
  /** Prefer this when set (email thread keys are mailbox#threadId, not mailbox#customer). */
  participantsIdentifiers?: string
  startKey: BaseMessageSchemeKeys | undefined,
  limit: number
  resetConversationUnreadCount?: boolean
}

export type ConnectedPhoneBaseInformation = {
  phoneNumbers?: DBObjectInterface<WhatsAppPhoneNumber[]>,
  conversations?: DBObjectInterface<Conversation[]>,
}

export interface Base64Attachment {
  resourceId: string
  fileName: string
  fileMimeType: string
  fileSize: number
  fileType: AttachmentType
}

export type BaseCustomerSchemeKeys = {
  // In an upcoming update meta will hide the user phone number and how a generated user id which is unique to this business
  // trying to use that to send a message to ths user from a different business will fail
  metaUserId?: string
  wa_id?: string // The real phone number id of the customer if phoneNumberId is BSUID

  phoneNumber?: string // This is a editable field and controlled by the business
  phoneNumberId: string // Might be 972505621234 or IL.1234567890
  countryCode: string
  associatedTo: string

  parsedPhoneNumber?: string // +972 50-562-1234
}

export type Customer = BaseCustomerSchemeKeys & {
  profileImage: string | null
  customerName: string // The name from whatsapp
  customerNickname?: string // The name the business gave them
  createdAt: number
  lastActiveAt: number
  email?: string
  description?: string // Free-text note controlled by the business
  platform?: PlatformType.whatsapp | PlatformType.instagram | PlatformType.facebookMessenger | PlatformType.web | PlatformType.email
  /** Coexistence smb_app_state_sync: false after a business-app contact remove (never hard-delete). */
  syncedFromBusinessApp?: boolean
  removedFromBusinessAppAt?: number
  /** Cached Green API checkWhatsapp result (30-day TTL via existsWhatsappCheckedAt). */
  existsWhatsapp?: boolean
  /** Unix seconds when existsWhatsapp was last verified. */
  existsWhatsappCheckedAt?: number
  /** Chat id returned by checkWhatsapp (may be @lid). */
  existsWhatsappChatId?: string
}

export interface ConversationTag {
  id: string
  title: string
  color: string
  associatedTo: string
  isSelected?: boolean
  /**
   * Cached Gmail user-label ids per connected mailbox (lowercase email).
   * Used for bidirectional tag ↔ Gmail label sync (justifies `gmail.modify`).
   */
  gmailLabelByMailbox?: Record<string, string>
}

export interface ConversationStatus {
  id: string
  title: string
  color: string
  associatedTo: string
  isSelected?: boolean
}

export type AISummarizeData = {
  shouldSummarize: boolean
}

export type LanguageInformation = {
  languageCode: string
  targetCountryCode?: string // "he-IL"
  autoTranslate: boolean
}

export interface ConversationGroup {
  id: string
  name: string
}

export enum UpdateConversationAction {
  silenced,
  pinConversation,
  aiFeatures,
  unreadCount,
  isOptoutFromMarketingMessages,
  isBlocked
}

export interface UpdatableConversationKeys {
  silenced?: boolean
  isBlocked?: boolean

  //Pin Conversation
  pinnedByAgents?: string[]
  pinnedAt?: number

  aiFeatures?: {
    autoTranslation?: LanguageInformation
  }

  statusCase: ConversationStatusCase
  answerMode: ConversationAnswerMode
  unreadCount: number
  isOptoutFromMarketingMessages?: boolean
}

export interface Conversation extends UpdatableConversationKeys {
  platformCompositionKey: string // whatsapp#<phoneNumber/page>Id

  associatedTo: string
  participantsIdentifiers: string // <phoneNumber/page>Id#customer<PhoneNumber/page>Id
  messages: Message[]
  lastMessage?: Message
  phoneNumberId: string
  messageWhatsAppId: string
  customerPhoneNumberId: string
  customer: Customer
  createdAt: number
  /** Sync cursor. Moves when the row changes, including a read, so resume-sync can find it. */
  updatedAt: number
  /**
   * Inbox clock and sort time. Set with updatedAt on real activity.
   * A read freezes the previous value here and only moves updatedAt.
   */
  activityAt?: number
  /**
   * Monotonic metadata generation. ADD +1 on status / answerMode / agents / tags writes.
   * Not bumped by messages or unread — used by clients to ignore stale full-row merges.
   */
  metaRevision?: number
  assignedTagIds?: string[]
  assignedAgentIds?: string[]

  // Added for group chats
  group?: ConversationGroup

  // This id is set when a new execution is created
  lastWorkflowExecutionId?: string
  // This object is queried when fetching conversations
  lastWorkflowExecution?: WorkflowExecution

  ai?: {
    tokensUsed?: number
    /**
     * Monotonic counter bumped when scheduling a debounced AI reply.
     * Delayed SQS jobs carry the epoch they were scheduled with; stale jobs drop.
     */
    replyEpoch?: number
  }

  lastSendMessageFromUser?: number
  lastScrollViewPosition?: number
  hasMoreItemsToFetch?: boolean
  lastEvaluatedKey?: any
  isSelected?: boolean
  /** Frontend-only: keep in unread filter while selected after opening with unreadCount > 0. */
  retainInUnreadFilterWhileSelected?: boolean

  /** Canonical email thread subject (normalized, without Re:/Fwd: prefix). */
  emailSubject?: string
  /** Union of CC addresses seen on this email thread. */
  emailCc?: string[]
  /**
   * Whether the first message on this email thread was sent from the mailbox (outgoing).
   * Set once with if_not_exists so the conversation list can show origin without loading messages.
   */
  emailOriginOutgoing?: boolean
}

/** Default IANA zone for AI “today/tomorrow” and opening-hours reasoning. */
export const DEFAULT_AI_TIMEZONE = 'Asia/Jerusalem'

export type AISettings = {
  tokens: number
  purchasedTokens: number
  overallTokens: number
  autoRenewable: boolean
  apiToken?: string
  baseInstructions?: string
  /**
   * IANA timezone used when the AI interprets “today” / “tomorrow” and business hours.
   * Defaults to Asia/Jerusalem when unset.
   */
  timezone?: string
  /**
   * When false, voice notes are not transcribed automatically.
   * Missing means on. Manual Transcribe still works.
   */
  autoTranscribeVoice?: boolean
  /**
   * Optional auto top-up when remaining AI tokens fall to `thresholdPercent` or below.
   * At most one config per business — create/update the same object.
   */
  autoCharge?: AiTokenAutoCharge
}

/** Remaining-token thresholds available for AI auto top-up. */
export type AiTokenAutoChargeThresholdPercent = 0 | 10 | 25

/**
 * Queued AI token top-up. Tokens are credited when queued; ILS is billed on
 * `chargeDate` as a line on the monthly saved-card document (not a separate Morning recurring).
 */
export type AiTokenAutoChargePendingTopUp = {
  /** Stable id for clearing after the monthly charge succeeds. */
  id: string
  /** ILS amount before VAT (same basis as `amount`). */
  amount: number
  thresholdPercent: AiTokenAutoChargeThresholdPercent
  /** Unix seconds when the top-up was queued. */
  createdAt: number
  /** `YYYY-MM-DD` — first of the month this top-up should appear on the invoice. */
  chargeDate: string
}

export type AiTokenAutoCharge = {
  /** ILS amount queued for the monthly document when the threshold is crossed. */
  amount: number
  /** Charge when remaining pool % crosses from above this value to at/below it. */
  thresholdPercent: AiTokenAutoChargeThresholdPercent
  /** User consented to automatic charges. */
  consented: boolean
  consentedAt?: number
  enabled: boolean
  /** Last successful auto-charge (unix seconds) — audit only. */
  lastChargedAt?: number
  /** Last claim / charge attempt (unix seconds) — double-charge guard. */
  lastAttemptAt?: number
  /** Consecutive failed charge attempts since the last success. */
  failureCount?: number
  /** Unix seconds of the last failed charge. */
  lastFailedAt?: number
  /** Short Morning/error reason for the last failure (no card data). */
  lastFailureReason?: string
  /** Why auto-charge was turned off by the server (e.g. charge_failed). */
  disabledReason?: string
  /** Top-ups waiting to be included on the next monthly saved-card document. */
  pendingTopUps?: AiTokenAutoChargePendingTopUp[]
}

export type StorageSettings = {
  maxSizeInBytes: number
  purchased: number
  size: number
}

export type SystemSettings = {
  manualToBotAfter24Hours: boolean
  showTaskBackgroundColorBasedOnStatus: boolean
  showConversationBackgroundColorBasedOnStatus: boolean
}

export type BusinessSettings = {
  associatedTo: string
  associatedToPartner?: string
  name?: string
  imageUrl?: string
  isActive: boolean

  subscription_id: string
  /**
   * Morning (Green Invoice) **client** UUID (`client.id`).
   * Documents, card tokens, and recurring charges are all queried by this id.
   * Distinct from `subscription_id`, which is a recurring-charge id.
   */
  morningClientId?: string
  subscriptionStartDate?: number
  subscriptionEndDate?: number
  subscriptionPlan?: PlanType
  isPaymentYearly?: boolean
  /**
   * `YYYY-MM` of the last month the 1st-of-month job charged this business.
   * Written by the billing job. A later onboarding must not change it.
   */
  monthlyBillingChargedFor?: string
  /**
   * When true, the 1st-of-month saved-card job may charge this business.
   * Missing or false leaves the business on its existing Morning recurring.
   */
  autoChargeEnrolled?: boolean
  /**
   * Optional monthly plan price in ILS before VAT.
   * Replaces the plan monthly price only.
   * Extra agents, storage, and AI top-ups are unchanged. `0` waives the plan line.
   */
  monthlyPlanPriceOverride?: number
  /** Saved Morning card token charged by the monthly job when set. */
  defaultPaymentTokenId?: string
  /**
   * When true, this business is approved to run without a saved card
   * (e.g. standing bank order). Hide the missing-payment banner.
   */
  noPaymentApproved?: boolean

  /**
   * API Gateway API key provisioned for this business (used to identify the
   * caller and attach it to a per-plan usage plan for throttling/quotas).
   * `apiKeyValue` is sensitive and must never be returned to clients.
   */
  apiKeyId?: string
  apiKeyValue?: string

  industry?: string
  about?: string

  // Representative contact information
  phoneNumbers?: string[]
  emails?: string[]

  ai?: AISettings
  storage: StorageSettings
  system: SystemSettings
  workflows?: WorkflowsSettings
  /** Per-business overrides for how many platform connections can be added. */
  platformLimits?: Partial<PlanPlatformLimits>
  /** Extra agent seats purchased on top of the plan default (owner + invited users). */
  additionalAgentsPurchased?: number
  /**
   * Last server-computed checkout quote awaiting Morning payment confirmation.
   * Written by POST /payment/{plan} for catalog plans; never trust client prices.
   */
  pendingCheckout?: {
    plan: PlanType
    planName: string
    isPaymentYearly: boolean
    agents: number
    storageGb: number
    extraAgents: number
    extraStorageGb: number
    priceExVat: number
    priceIncVat: number
    description: string
    createdAt: number
  }
}

export type WorkflowsSettings = {
  executionTTLinDays: number
}

export enum PlatformType {
  fireberry = 'powerlink',
  greenAPI = 'greenAPI',
  whatsapp = 'whatsapp',
  facebookMessenger = 'facebookMessenger',
  pingmee = 'pingmee',
  instagram = 'instagram',
  web = 'web',
  email = 'email',
}

export type Platform = {
  id: string
  associatedTo: string
  type: PlatformType
  data: any
}

export type PlatformWhatsapp = {
  wa_business_name: string
  wa_token: string
  wa_business_id: string
  wa_phone_number_id: string
}

export type PlatformFireberry = {
  token: string
}

export type PlatformFacebookMessenger = {
  id: string
  name: string
  access_token: string,
  instagram_business_account_id?: string
  instagram_username?: string
}

/** Embed options baked into the website widget `<script>` tag (extensible). */
export type PlatformWebEmbedSettings = {
  /** First automated message shown when the thread is empty */
  greeting?: string
  /**
   * Teaser copy shown next to the closed launcher bubble.
   * Uses title + starterOptions for the header line and suggestion chips.
   */
  launcherGreeting?: string
  /** Accent / chrome color (CSS hex) */
  primaryColor?: string
  /** Widget header / brand avatar (https CloudFront/S3 URL) */
  avatarUrl?: string
  /** Launcher + panel side of the viewport */
  position?: 'left' | 'right'
  /** Widget header title */
  title?: string
  /** Widget header subtitle */
  subtitle?: string
  /**
   * Widget chrome: light, dark, or auto (follow the host page / system).
   * Auto uses the embed site's dark class / color-scheme when present.
   */
  appearance?: 'light' | 'dark' | 'auto'
  /** Message list and composer text direction */
  direction?: 'ltr' | 'rtl'
  /** Composer input placeholder */
  placeholder?: string
  /**
   * Tappable starters shown in an empty thread. Each may also appear on the
   * closed-launcher quick-selection chips when `showInQuickSelection` is true.
   */
  starterOptions?: Array<string | {
    label: string
    /** Closed-launcher quick selection. Default true when omitted. */
    showInQuickSelection?: boolean
  }>
  /**
   * Business WhatsApp number for the widget header CTA (digits only, country code included).
   * When set, the visitor widget shows a button that opens wa.me.
   */
  whatsappPhone?: string
  /** Optional prefilled message when opening WhatsApp from the widget CTA */
  whatsappMessage?: string
}

/** Connected website chat site (one selectable line per site URL). */
export type PlatformWeb = {
  siteUrl: string
  /** Unique conversation line id (digits only). */
  id?: string
  /** Display name in inbox platform picker and widget header */
  name?: string
  settings?: PlatformWebEmbedSettings
}

export type PlatformEmailAuthStatus = 'ok' | 'needs_reconnect'

/**
 * Connected email account (Gmail or Outlook) under one PlatformType.email.
 * ConnectedPlatforms may store an array of these accounts in `Platform.data`.
 * Distinct from LoginPlatform.email (auth login method).
 */
export type PlatformEmail = {
  provider: 'gmail' | 'outlook'
  emailAddress: string
  access_token: string
  refresh_token: string
  /** Unix epoch ms when the access token expires. */
  expires_at: number
  googleAccountId?: string
  microsoftUserId?: string
  /** Display name for inbox / platform picker */
  name?: string
  /**
   * Set to `needs_reconnect` when refresh_token is revoked / invalid.
   * Cleared to `ok` on successful OAuth reconnect or token refresh.
   */
  authStatus?: PlatformEmailAuthStatus
  /** Unix epoch ms when auth last failed (optional). */
  authErrorAt?: number
}

export type UserSchemaKeys = {
  email: string
  associatedTo: string
}

export enum UserType {
  owner = 'owner',
  admin = 'admin',
  agent = 'agent', // can view all conversation associated to a platform
  member = 'member', // can view only conversation associated to a him
  ai = 'ai'
}

export enum UserPermission {
  all = 'all',
  conversationListAgents = 'conversationListAgents',
  messages = 'messages',
  contacts = 'contacts',
  aiAgents = 'aiAgents',
  workflows = 'workflows',
  campaigns = 'campaigns',
  templates = 'templates',
  integrations = 'integrations'
}

export enum UserStatus {
  active = 'active',
  inActive = 'inactive',
  invited = 'invited'
}

export interface OverviewBoardConfig {
  columnStatuses: string[]
  hiddenColumnStatuses?: string[]
}

export type UserSettings = {
  blurImages: boolean
  systemLanguage: string
  filterOptions?: UserFilterOptions
  overviewPagePreferences?: OverviewBoardConfig,
  finishedOnboarding: boolean
  // Should show the new overview page tutorial
  finishedOverview: boolean
  /** Cursor for product update toasts — updates with createdAt <= this are treated as seen */
  lastSeenProductUpdateAt?: number
  /** WhatsApp line id to use when a conversation deep link has no phoneNumberId. */
  defaultWhatsappPhoneNumberId?: string
  /** Platform ids muted for web push. Absent/empty = all platforms enabled. */
  pushDisabledPlatformIds?: string[]
}

export type UserFilterOptions = {
  conversation?: {
    defaultHeaderTab: FilterOptionType,
    rules: FilterRule[]
  }
}

export type UserPublicInformation = UserSchemaKeys & {
  name: string
  type: UserType
  status: UserStatus
  permissions: UserPermission[]
  platformAccess: SelectablePlatform[]
  profileImage?: string
  isConnected?: boolean
  connectedVia: LoginPlatform
  settings: UserSettings
  creationDate?: number
}

export type User = UserPublicInformation & {
  password: string
  morningUserId?: string
}

export type ActiveConnectionSchemeKeys = {
  connectionId: string;
  associatedTo: string
  associatedToAgent: string
  expiresAt: number
}

export enum MessageDirection {
  incoming = 'incoming',
  outgoing = 'outgoing'
}

export type MessageReaction = {
  id: string
  messagePlatform: PlatformType
  associatedToMessageId: string,
  emoji: string
  senderId: string
  receiver: string
  createdAt: number
}

export type InitialBaseInformation = {
  phoneNumbers?: DBObjectInterface<WhatsAppPhoneNumber[]>,
  connectedPlatforms?: Platform[],
  conversations?: DBObjectInterface<Conversation[]>,
  agents?: DBObjectInterface<UserPublicInformation[]>
  conversationTags?: DBObjectInterface<ConversationTag[]>
  conversationStatuses?: DBObjectInterface<ConversationStatus[]>
  businessSettings?: BusinessSettings,
  agentSettings?: UserSettings
  /** Unseen product updates for this agent (createdAt > lastSeenProductUpdateAt), oldest first */
  productUpdates?: ProductUpdate[]
}

export type DBObjectInterface<T> = {
  dbObject: T,
  hasMoreItemsToFetch: boolean,
  lastEvaluatedKey: Record<string, any> | undefined
}

export enum ConversationStatusCase {
  open = 'open',
  closed = 'closed',
  standby = 'standby'
}

export enum ConversationAnswerMode {
  bot = 'bot',
  manual = 'manual',
  ai = 'ai'
}

export type PingmeeToken = {
  associatedToAgent: string,
  associatedTo: string,
  token: string,
}