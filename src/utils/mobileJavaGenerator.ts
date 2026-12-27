export {
  escapeJavaString,
  generateAndroidMainActivity,
  generateRuntimeInstaller,
  generateAndroidGameActivity,
  generateSkivoltRuntimeBridge,
  generateAndroidManifestXml,
  generateBuildGradleKts,
  generateCMakeLists,
  generateRuntimeCpp,
  generateBuildRuntimeSh,
  buildAndroidProjectFiles,
  tokenizeAndroidLine,
} from './mobileAndroidProject';

export type {
  AndroidFileId,
  AndroidFileLang,
  AndroidProjectFile,
  CodeToken,
  CodeTokenType,
} from './mobileAndroidProject';

import { CodeToken, tokenizeAndroidLine } from './mobileAndroidProject';

export function tokenizeJavaLine(line: string): CodeToken[] {
  return tokenizeAndroidLine(line, 'java');
}
