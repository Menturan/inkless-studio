/** The preview text in the font picker: Swedish for Swedish browsers, English otherwise. */
export function pickerSampleText(language: string): string {
  return language.toLowerCase().startsWith('sv') ? 'Hemmagjord sylt' : 'Homemade jam';
}
