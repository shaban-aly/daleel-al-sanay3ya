"use client";

import { AvatarPicker } from "@/components/ui";

export interface ProfileAvatarPickerProps {
  fullName: string;
  currentAvatarPath: string | null;
  disabled?: boolean;
  error?: string;
  vertical?: boolean;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  onFileReady: (file: File | null) => void;
  onCompressingChange: (compressing: boolean) => void;
}

export function ProfileAvatarPicker(props: ProfileAvatarPickerProps) {
  return <AvatarPicker {...props} />;
}
