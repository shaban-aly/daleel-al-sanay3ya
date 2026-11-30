"use client";

import * as React from "react";
import { VerificationModal } from "./VerificationModal";
import { ExtendSubscriptionModal } from "./ExtendSubscriptionModal";
import { TechnicianEngagementModal } from "./TechnicianEngagementModal";
import { ConfirmDeleteUnclaimedModal } from "./ConfirmDeleteUnclaimedModal";
import { ConfirmCancelSubscriptionModal } from "./ConfirmCancelSubscriptionModal";
import { AddTechnicianModal } from "./AddTechnicianModal";
import {
  EditTechnicianModal,
  type EditTechnicianPayload,
} from "./EditTechnicianModal";
import type { Category, Area } from "@/features/taxonomy";
import type { TechnicianListItem } from "../types";

export interface TechniciansModalsProps {
  activeModal: string | null;
  activeTech: TechnicianListItem | null;
  categories: Category[];
  areas: Area[];
  isProcessing: boolean;
  modalError?: string | null;
  onClearError?: () => void;
  onClose: () => void;
  onApprove: (tech: TechnicianListItem) => Promise<{ ok: boolean; error?: string }>;
  onReject: (
    tech: TechnicianListItem,
    reason: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onToggleVerified: (tech: TechnicianListItem) => Promise<void>;
  onExtendSubscription: (
    tech: TechnicianListItem,
    days: number
  ) => Promise<{ ok: boolean; error?: string }>;
  onCancelSubscription: (
    tech: TechnicianListItem,
    adminNote?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteTechnician: (
    tech: TechnicianListItem
  ) => Promise<{ ok: boolean; error?: string }>;
  onTechnicianAdded: (newTech: { id: string; fullName: string }) => void;
  onUpdateTechnician: (
    tech: TechnicianListItem,
    payload: EditTechnicianPayload
  ) => Promise<{ ok: boolean; error?: string }>;
}

export const TechniciansModals: React.FC<TechniciansModalsProps> = ({
  activeModal,
  activeTech,
  categories,
  areas,
  isProcessing,
  modalError,
  onClearError,
  onClose,
  onApprove,
  onReject,
  onToggleVerified,
  onExtendSubscription,
  onCancelSubscription,
  onDeleteTechnician,
  onTechnicianAdded,
  onUpdateTechnician,
}) => {
  const verificationModalTech = activeModal === "verify" ? activeTech : null;
  const editModalTech = activeModal === "edit" ? activeTech : null;
  const extendModalTech = activeModal === "extend" ? activeTech : null;
  const cancelSubModalTech = activeModal === "cancel-sub" ? activeTech : null;
  const engagementModalTech = activeModal === "engagement" ? activeTech : null;
  const deleteModalTech = activeModal === "delete" ? activeTech : null;

  const activeCategories = React.useMemo(
    () => categories.filter((c) => c.is_active),
    [categories]
  );

  const activeAreas = React.useMemo(
    () => areas.filter((a) => a.is_active),
    [areas]
  );

  const editCategories = React.useMemo(
    () =>
      categories
        .filter((c) => c.is_active || c.id === editModalTech?.category_id)
        .map((c) => (c.is_active ? c : { ...c, name: `${c.name} (معطّلة)` })),
    [categories, editModalTech?.category_id]
  );

  const editAreas = React.useMemo(
    () =>
      areas
        .filter((a) => a.is_active || a.id === editModalTech?.area_id)
        .map((a) => (a.is_active ? a : { ...a, name: `${a.name} (معطّلة)` })),
    [areas, editModalTech?.area_id]
  );

  return (
    <>
      <VerificationModal
        isOpen={activeModal === "verify" && Boolean(verificationModalTech)}
        onClose={onClose}
        technician={verificationModalTech}
        onApprove={onApprove}
        onReject={onReject}
        onToggleVerified={onToggleVerified}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={onClearError}
      />

      <ExtendSubscriptionModal
        isOpen={activeModal === "extend" && Boolean(extendModalTech)}
        onClose={onClose}
        technician={extendModalTech}
        onConfirmExtend={onExtendSubscription}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={onClearError}
      />

      <TechnicianEngagementModal
        isOpen={activeModal === "engagement" && Boolean(engagementModalTech)}
        onClose={onClose}
        technician={engagementModalTech}
      />

      <ConfirmDeleteUnclaimedModal
        isOpen={activeModal === "delete" && Boolean(deleteModalTech)}
        onClose={onClose}
        technician={deleteModalTech}
        onConfirmDelete={onDeleteTechnician}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={onClearError}
      />

      <ConfirmCancelSubscriptionModal
        key={cancelSubModalTech?.id ?? "cancel-sub"}
        isOpen={activeModal === "cancel-sub" && Boolean(cancelSubModalTech)}
        onClose={onClose}
        technician={cancelSubModalTech}
        onConfirmCancel={onCancelSubscription}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={onClearError}
      />

      <AddTechnicianModal
        isOpen={activeModal === "add"}
        onClose={onClose}
        categories={activeCategories}
        areas={activeAreas}
        onSuccess={onTechnicianAdded}
      />

      <EditTechnicianModal
        isOpen={activeModal === "edit" && Boolean(editModalTech)}
        onClose={onClose}
        technician={editModalTech}
        categories={editCategories}
        areas={editAreas}
        onSave={onUpdateTechnician}
        isProcessing={isProcessing}
      />
    </>
  );
};
