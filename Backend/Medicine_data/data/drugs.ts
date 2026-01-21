export interface Drug {
  id: string;
  name: string;
  safetyLevel: 'safe' | 'caution' | 'warning';
  classification: string;
  suitableFor: string;
  instructions: string;
  manufacturer: string;
  contraindications: string;
  warning: string;
  ageGroups: ('children' | 'adults' | 'elderly')[];
}

export const mockDrugs: Drug[] = [

];
