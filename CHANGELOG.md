# CHANGELOG.md

## 1.0.16
### Added
- Added an optional `options.pageId` to `@amazon-connect/workspace` `WorkspaceClient.createWorkspaceInstance`, to name the page the workspace renders, for example `connect:AGENT`
- Added `pauseContact` and `resumeContact` to `@amazon-connect/contact` `ContactClient`, to pause and resume a task or email contact
- Added `saveDraftEmail` to `@amazon-connect/email` `EmailClient`, to save draft email metadata and message content to the backend
- Added `FlowQuickConnect` (`type: "flow"`) to the `@amazon-connect/contact` `QuickConnect` union. `AgentClient.listQuickConnects` returns quick connects for agent-initiated flows, and `ContactClient.addParticipant` accepts them to start the flow on a chat contact

### Updated
- Updated `@amazon-connect/core`: `MetricOptions` accepts an optional `performanceMeasure`. When it is `true`, a duration counter also writes a `performance.measure` named `connect.span.<metricName>` over its published duration, so a browser performance trace can show the duration as a span. Off by default.

## 1.0.15
### Added
- Added `getNetworkType` to `@amazon-connect/user` `UserClient`, returning the current user's network type (`"DUAL_STACK"` or `"IPV4"`)
- Added `getAllContactAttributes` to `@amazon-connect/contact` `ContactClient`, returning every attribute on a contact as plain string values
- Added `getContactAttribute` and `getContactAttributes` to `@amazon-connect/contact` `ContactClient`, returning contact attribute values as plain strings

### Updated
- Updated `@amazon-connect/file`: `FileClient.getAttachedFileUrl` accepts an optional `contentDisposition` (`"INLINE"` or `"ATTACHMENT"`) to choose whether the returned url renders the file in the browser or downloads it
- Updated `@amazon-connect/contact`: `ContactClient.getAttribute` now returns `AttributeDetail` (`{ name, value }`) instead of `string`, to match the value actually being returned. `getAttribute` is deprecated: use `getContactAttribute`, which returns the attribute value as a `string`.

## 1.0.14
### Added
- Initial release of `@amazon-connect/contact-ui`, providing contact-scoped UI action interceptors built on the extensibility framework

## 1.0.13
### Added
- Initial release of `@amazon-connect/extensibility`, providing the generic extensibility framework and interceptor API of the Amazon Connect SDK

## 1.0.12

### Added
- Initial release of `@amazon-connect/app-manager-agent`, providing the ability to integrate contact-scoped AWS-managed applications with Amazon Connect Streams
- Initial release of `@amazon-connect/ai-agents`, providing the ability to interact with Connect Assistant functionality

### Updated
- Updated `@amazon-connect/contact`, `@amazon-connect/user` and `@amazon-connect/email` to support additional APIs

### Bug Fix
- Updated the `AgentRoutingProfileChannelTypes` type definition to use uppercase values ("VOICE", "CHAT", "TASK", "EMAIL") instead of lowercase, fixing a casing inconsistency

## 1.0.11
### Updated
- Updated `@amazon-connect/voice` to support additional APIs

## 1.0.10
### Added
- Initial release of `@amazon-connect/app-manager`, providing the ability to integrate AWS-managed applications with Amazon Connect Streams

### Updated
- Updated `@amazon-connect/contact` and `@amazon-connect/voice` to support additional APIs

## 1.0.9
### Added
- Initial release of `@amazon-connect/activity`, providing the ability to handle session inactivity warnings through the `SessionExpirationWarningClient`

### Updated
- Updated `@amazon-connect/contact` to support additional APIs

## 1.0.8
### Updated
- Updated `@amazon-connect/site-streams` to support ACGR functionality for `AmazonConnectStreams`

## 1.0.7
### Added
  - Initial release of `@amazon-connect/app-controller`, providing the ability to control applications in the workspace
  
## 1.0.6
### Updated
  - `@amazon-connect/contact`
    - `AgentClient`: Fixed issue that may cause errors when invoking `setOffline`
  
## 1.0.5
### Added
  - New APIs to `ContactClient`, `AgentClient` and `VoiceClient`
### Updated
  - Deprecated `getType`,`onDestroyed` and `offDestroyed` from `ContactClient`
  - Deprecated `getDialableCountries` from `AgentClient`
  - Deprecated `getPhoneNumber` from `VoiceClient`

## 1.0.4
### Added
  - Initial release of `@amazon-connect/email`, providing the ability to handle email contacts through the `EmailClient`
  - Initial release of `@amazon-connect/file`, providing the ability to handle attachments through the `FileClient`
  - Initial release of `@amazon-connect/message-template`, providing the ability to work with message templates through the `MessageTemplateClient`
  - Initial release of `@amazon-connect/quick-responses`, providing the ability to search quick responses through the `QuickResponsesClient` 

### Updated
  - `@amazon-connect/contact`
    - `AgentClient`: Fixed AgentState and AgentStateChanged type
  - `@amazon-connect/user`
    - `SettingsClient`: Fixed the getLanguage type and UserLanguageChanged type
  - `@amazon-connect/voice`
    - Renamed `VoiceRequests` enum to `VoiceRoutes`

## 1.0.3
  - Initial release of the `user` module
  - Added onConnected event in the `contact` module

## 1.0.2
  - Initial release of the `contact`, `voice` and `theme` modules

## 1.0.0
  - Initial release of the Amazon Connect SDK, along with the `app`, `core`, and `workspace-types` modules.