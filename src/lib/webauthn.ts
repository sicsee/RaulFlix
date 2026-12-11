import "server-only";

export {
  createPasskeyRegistrationOptions,
  verifyPasskeyRegistration,
  createPasskeyAuthenticationOptions,
  verifyPasskeyAuthentication,
  listPasskeys,
  deletePasskey,
  hasPasskeys,
  hasPasskeys as hasAnyPasskey,
} from "./passkeys";
