"use client";

import DrawingCanvas from "../DrawingCanvas/DrawingCanvas";

interface DrawingPhaseProps {
  prompt: string;
  onSubmit: (dataUrl: string) => void;
}

export default function DrawingPhase({ prompt, onSubmit }: DrawingPhaseProps) {
  return (
    <div className="animate-fade" style={{ height: '100%' }}>
      <DrawingCanvas prompt={prompt} onSave={onSubmit} />
    </div>
  );
}
