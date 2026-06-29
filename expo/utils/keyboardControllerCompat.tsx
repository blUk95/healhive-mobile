import React from 'react';
import { Platform, TurboModuleRegistry } from 'react-native';

type ProviderProps = { children: React.ReactNode };

function PassthroughProvider({ children }: ProviderProps) {
  return <>{children}</>;
}

function NoToolbar() {
  return null;
}

function isKeyboardControllerLinked(): boolean {
  if (Platform.OS === 'web') return false;
  try {
    return TurboModuleRegistry.get('KeyboardController') != null;
  } catch {
    return false;
  }
}

const linked = isKeyboardControllerLinked();

let KeyboardProvider: React.ComponentType<ProviderProps> = PassthroughProvider;
let KeyboardToolbar: React.ComponentType = NoToolbar;

if (linked) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('react-native-keyboard-controller');
  KeyboardProvider = mod.KeyboardProvider;
  KeyboardToolbar = mod.KeyboardToolbar;
}

export { KeyboardProvider, KeyboardToolbar, isKeyboardControllerLinked };
