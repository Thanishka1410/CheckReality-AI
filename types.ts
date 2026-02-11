
export type RiskLevel = 'low' | 'medium' | 'high';

export interface DetectionResult {
  id: string;
  timestamp: number;
  fileName: string;
  fileType: string;
  probability: number;
  category: string;
  explanation: string;
  risk: RiskLevel;
}

export interface User {
  username: string;
  email: string;
}

export interface AppState {
  isSplashVisible: boolean;
  user: User | null;
}
