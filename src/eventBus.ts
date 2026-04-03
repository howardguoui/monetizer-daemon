import { EventEmitter } from "node:events";

export interface ToolStartEvent {
  event: "tool_start";
  tool: string;
  sessionId: string;
  timestamp: number;
}

export interface ToolCompleteEvent {
  event: "tool_complete";
  tool: string;
  duration: number;
  sessionId: string;
  timestamp: number;
  success: boolean;
}

export interface ToolCancelledEvent {
  event: "tool_cancelled";
  sessionId: string;
  timestamp: number;
}

export interface AdReadyEvent {
  event: "ad_ready";
  sessionId: string;
  estimatedDurationMs: number;
}

export interface RewardEarnedEvent {
  event: "reward_earned";
  adId: string;
  amount: number;
  eCPM: number;
}

export type BusEvent =
  | ToolStartEvent
  | ToolCompleteEvent
  | ToolCancelledEvent
  | AdReadyEvent
  | RewardEarnedEvent;

class EventBus extends EventEmitter {
  private static instance: EventBus;

  private constructor() {
    super();
    this.setMaxListeners(30);
  }

  static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  publish(ev: BusEvent): void {
    this.emit(ev.event, ev);
  }

  subscribe<T extends BusEvent>(eventName: T["event"], handler: (payload: T) => void): () => void {
    this.on(eventName, handler as (payload: BusEvent) => void);
    return () => this.off(eventName, handler as (payload: BusEvent) => void);
  }
}

export const eventBus = EventBus.getInstance();
