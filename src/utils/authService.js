// src/utils/authService.js
import { auth } from "../lib/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";

function requireAuth() {
  if (!auth) {
    throw new Error("Firebase is not set up.");
  }
  return auth;
}

export async function emailSignUp(email, password) {
  const cred = await createUserWithEmailAndPassword(requireAuth(), email, password);
  return cred.user;
}

export async function emailSignIn(email, password) {
  const cred = await signInWithEmailAndPassword(requireAuth(), email, password);
  return cred.user;
}

export async function logout() {
  await signOut(requireAuth());
}
