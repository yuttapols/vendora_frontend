export interface StepProps {
  onNext: () => void;
  /** Rendered next to the primary button (Back / Skip). */
  actions: React.ReactNode;
}
