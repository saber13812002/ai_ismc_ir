/*
 * ISMC Services Â· standalone, dependency-free JavaScript
 * To connect a service, enter its VERIFIED URL in SERVICE_LINKS below.
 * URLs intentionally left blank show a service-details dialog instead.
 */
const SERVICE_LINKS = {
  finetune: '',
  benchmark: '',
  asr: 'https://ai.ismc.ir/asr/', // Set this only after verifying the real ASR landing URL
  ocr: 'https://ai.ismc.ir/ocr/',
  rag: 'https://ai.ismc.ir/ragbench/',
  llmhub: 'https://llmhub.ai.ismc.ir/',
  dataset: '',
  gateway: ''
};

const SERVICES = [
  {
    id:'finetune', title:'Ù¾Ø§ÛŒÙ¾â€ŒÙ„Ø§ÛŒÙ† ÙØ§ÛŒÙ†â€ŒØªÛŒÙˆÙ†', en:'FINE-TUNING PIPELINE', category:'ØªÙˆØ³Ø¹Ù‡ Ù…Ø¯Ù„', filter:'model', icon:'layers',
    description:'Ø³ÙØ§Ø±Ø´ÛŒâ€ŒØ³Ø§Ø²ÛŒ Ùˆ ØªÙ†Ø¸ÛŒÙ… Ø¯Ù‚ÛŒÙ‚ Ù…Ø¯Ù„â€ŒÙ‡Ø§ÛŒ Ø²Ø¨Ø§Ù†ÛŒ Ø¨Ø±Ø§ÛŒ Ú©Ø§Ø±Ø¨Ø±Ø¯Ù‡Ø§ÛŒ ØªØ®ØµØµÛŒ Ùˆ Ø¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ø§Ø®ØªØµØ§ØµÛŒ.',
    details:'ÛŒÚ© Ù…Ø³ÛŒØ± Ù…ØªÙ…Ø±Ú©Ø² Ø¨Ø±Ø§ÛŒ Ù…Ø¯ÛŒØ±ÛŒØª ÙØ±Ø¢ÛŒÙ†Ø¯ ØªÙ†Ø¸ÛŒÙ… Ø¯Ù‚ÛŒÙ‚ Ù…Ø¯Ù„Ø› Ø§Ø² Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø¯Ø§Ø¯Ù‡ Ùˆ Ø§Ù†ØªØ®Ø§Ø¨ ØªÙ†Ø¸ÛŒÙ…Ø§Øª ØªØ§ Ø§Ø¬Ø±Ø§ÛŒ Ø¢Ù…ÙˆØ²Ø´ Ùˆ Ø¨Ø±Ø±Ø³ÛŒ Ø®Ø±ÙˆØ¬ÛŒâ€ŒÙ‡Ø§.',
    uses:['Ø§Ù†ØªØ®Ø§Ø¨ Ù…Ø¯Ù„ Ù¾Ø§ÛŒÙ‡ Ùˆ Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø¯Ø§Ø¯Ù‡ Ø¢Ù…ÙˆØ²Ø´ÛŒ','Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ùˆ Ø§Ø¬Ø±Ø§ÛŒ Ù…Ø±Ø§Ø­Ù„ ÙØ§ÛŒÙ†â€ŒØªÛŒÙˆÙ†','Ø¨Ø±Ø±Ø³ÛŒ Ø®Ø±ÙˆØ¬ÛŒ Ùˆ Ù†ØªÛŒØ¬Ù‡ Ø¢Ù…ÙˆØ²Ø´']
  },
  {
    id:'benchmark', title:'Ù¾Ø§ÛŒÙ¾â€ŒÙ„Ø§ÛŒÙ† Ø¨Ù†Ú†Ù…Ø§Ø±Ú©', en:'BENCHMARK PIPELINE', category:'Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ù…Ø¯Ù„', filter:'model', icon:'chart',
    description:'Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ø³Ø§Ø®Øªâ€ŒÛŒØ§ÙØªÙ‡ Ùˆ Ù…Ù‚Ø§ÛŒØ³Ù‡ Ø¹Ù…Ù„Ú©Ø±Ø¯ Ù…Ø¯Ù„â€ŒÙ‡Ø§ Ø¨Ø§ Ù…Ø¹ÛŒØ§Ø±Ù‡Ø§ Ùˆ Ù…Ø¬Ù…ÙˆØ¹Ù‡â€ŒØ¢Ø²Ù…ÙˆÙ†â€ŒÙ‡Ø§ÛŒ Ù…Ø´Ø®Øµ.',
    details:'Ø³Ø§Ù…Ø§Ù†Ù‡â€ŒØ§ÛŒ Ø¨Ø±Ø§ÛŒ Ø§Ø¬Ø±Ø§ÛŒ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒâ€ŒÙ‡Ø§ÛŒ Ù‚Ø§Ø¨Ù„ ØªÚ©Ø±Ø§Ø± Ùˆ Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ùˆ Ù…Ù‚Ø§ÛŒØ³Ù‡ Ù†ØªØ§ÛŒØ¬ Ù…Ø¯Ù„â€ŒÙ‡Ø§ Ø¯Ø± Ø³Ù†Ø§Ø±ÛŒÙˆÙ‡Ø§ÛŒ Ù…Ø®ØªÙ„Ù.',
    uses:['ØªØ¹Ø±ÛŒÙ Ø³Ù†Ø§Ø±ÛŒÙˆ Ùˆ Ù…Ø¬Ù…ÙˆØ¹Ù‡â€ŒØ¢Ø²Ù…ÙˆÙ†','Ù…Ù‚Ø§ÛŒØ³Ù‡ Ø¹Ù…Ù„Ú©Ø±Ø¯ Ù…Ø¯Ù„â€ŒÙ‡Ø§ Ùˆ Ø®Ø±ÙˆØ¬ÛŒâ€ŒÙ‡Ø§','Ø¨Ø±Ø±Ø³ÛŒ Ø³Ù†Ø¬Ù‡â€ŒÙ‡Ø§ Ùˆ Ú¯Ø²Ø§Ø±Ø´ Ù†ØªØ§ÛŒØ¬']
  },
  {
    id:'asr', title:'ØªØ¨Ø¯ÛŒÙ„ Ú¯ÙØªØ§Ø± Ø¨Ù‡ Ù…ØªÙ†', en:'ASR Â· SPEECH TO TEXT', category:'Ù¾Ø±Ø¯Ø§Ø²Ø´ ØµÙˆØª', filter:'media', icon:'wave',
    description:'ØªØ¨Ø¯ÛŒÙ„ Ù…Ø­ØªÙˆØ§ÛŒ ØµÙˆØªÛŒ Ø¨Ù‡ Ù…ØªÙ† ÙØ§Ø±Ø³ÛŒØŒ Ù…Ù†Ø§Ø³Ø¨ Ø¨Ø±Ø§ÛŒ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø¯Ø± Ø¬Ø±ÛŒØ§Ù†â€ŒÙ‡Ø§ÛŒ Ú©Ø§Ø±ÛŒ Ùˆ Ù¾Ú˜ÙˆÙ‡Ø´ÛŒ.',
    details:'Ø³Ø±ÙˆÛŒØ³ ØªØ´Ø®ÛŒØµ Ø®ÙˆØ¯Ú©Ø§Ø± Ú¯ÙØªØ§Ø± Ø¨Ø±Ø§ÛŒ ØªØ¨Ø¯ÛŒÙ„ ÙØ§ÛŒÙ„ ØµÙˆØªÛŒ Ùˆ ØµØ¯Ø§ÛŒ Ø¶Ø¨Ø·â€ŒØ´Ø¯Ù‡ Ø¨Ù‡ Ù…ØªÙ†Ø› ÙˆØ±ÙˆØ¯ÛŒ Ùˆ Ø®Ø±ÙˆØ¬ÛŒ Ø¯Ù‚ÛŒÙ‚ Ø·Ø¨Ù‚ Ù…Ø³ØªÙ†Ø¯Ø§Øª Ø³Ø±ÙˆÛŒØ³ ØªØ¹ÛŒÛŒÙ† Ù…ÛŒâ€ŒØ´ÙˆØ¯.',
    uses:['Ù¾ÛŒØ§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù…Ø­ØªÙˆØ§ÛŒ ØµÙˆØªÛŒ Ùˆ Ú¯ÙØªâ€ŒÙˆÚ¯ÙˆÙ‡Ø§','Ù¾Ø±Ø¯Ø§Ø²Ø´ ØµÙˆØª Ø¯Ø± Ø³Ø§Ù…Ø§Ù†Ù‡â€ŒÙ‡Ø§ÛŒ Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ','Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø§Ø² Ù†ØªØ§ÛŒØ¬ Ø¯Ø± ØªØ­Ù„ÛŒÙ„ Ù…ØªÙ† Ùˆ Ø¬Ø³Øªâ€ŒÙˆØ¬Ùˆ']
  },
  {
    id:'ocr', title:'Ø§Ø³ØªØ®Ø±Ø§Ø¬ Ù…ØªÙ† Ø§Ø² ØªØµÙˆÛŒØ±', en:'OCR Â· DOCUMENT INTELLIGENCE', category:'Ù¾Ø±Ø¯Ø§Ø²Ø´ Ø³Ù†Ø¯', filter:'media', icon:'scan',
    description:'Ø§Ø³ØªØ®Ø±Ø§Ø¬ Ù…ØªÙ† Ø§Ø² ØªØµØ§ÙˆÛŒØ± Ùˆ Ø§Ø³Ù†Ø§Ø¯ Ø§Ø³Ú©Ù†â€ŒØ´Ø¯Ù‡ Ø¨Ø±Ø§ÛŒ ØªØ¨Ø¯ÛŒÙ„ Ù…Ø­ØªÙˆØ§ÛŒ ØªØµÙˆÛŒØ±ÛŒ Ø¨Ù‡ Ø¯Ø§Ø¯Ù‡ Ù‚Ø§Ø¨Ù„ Ù¾Ø±Ø¯Ø§Ø²Ø´.',
    details:'Ø¨Ø®Ø´ OCR Ø¨Ø±Ø§ÛŒ Ø¯Ø±ÛŒØ§ÙØª ØªØµÙˆÛŒØ± Ùˆ Ø§Ø³Ù†Ø§Ø¯ Ùˆ Ø§Ø³ØªØ®Ø±Ø§Ø¬ Ù…Ø­ØªÙˆØ§ÛŒ Ù…ØªÙ†ÛŒ Ø¢Ù†â€ŒÙ‡Ø§ Ø·Ø±Ø§Ø­ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª. ÙˆÛŒÚ˜Ú¯ÛŒâ€ŒÙ‡Ø§ÛŒ Ø¯Ù‚ÛŒÙ‚ Ù¾Ø³ Ø§Ø² Ø§ØªØµØ§Ù„ Ø³Ø±ÙˆÛŒØ³ Ø«Ø¨Øª Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯.',
    uses:['ØªØ¨Ø¯ÛŒÙ„ Ø³Ù†Ø¯ Ø§Ø³Ú©Ù†â€ŒØ´Ø¯Ù‡ Ø¨Ù‡ Ù…ØªÙ†','Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù…Ø­ØªÙˆØ§ÛŒ Ø§Ø³ØªØ®Ø±Ø§Ø¬â€ŒØ´Ø¯Ù‡ Ø¨Ø±Ø§ÛŒ Ø¬Ø³Øªâ€ŒÙˆØ¬Ùˆ','Ù¾Ø±Ø¯Ø§Ø²Ø´ Ù…ØªÙ† Ø¯Ø± Ú¯Ø±Ø¯Ø´â€ŒÚ©Ø§Ø±Ù‡Ø§ÛŒ Ø¯ÛŒØ¬ÛŒØªØ§Ù„']
  },
  {
    id:'rag',
    title:'Ø³Ø§Ù…Ø§Ù†Ù‡ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ùˆ Ø¨Ù†Ú†Ù…Ø§Ø±Ú© RAG',
    en:'RAG BENCHMARK PLATFORM',
    category:'Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ Ùˆ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ø¯Ø§Ù†Ø´',
    filter:'platform',
    icon:'file-search',
    description:'Ø¢Ø²Ù…Ø§ÛŒØ´ØŒ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ùˆ Ù…Ù‚Ø§ÛŒØ³Ù‡ Ù…Ø¹Ù…Ø§Ø±ÛŒâ€ŒÙ‡Ø§ÛŒ Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ Ø¯Ø§Ù†Ø´ Ùˆ ØªÙˆÙ„ÛŒØ¯ Ù¾Ø§Ø³Ø® Ù…Ø¨ØªÙ†ÛŒ Ø¨Ø± Ø§Ø³Ù†Ø§Ø¯.',
    details:'Ø¨Ø³ØªØ± ØªØ®ØµØµÛŒ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ø¹Ù…Ù„Ú©Ø±Ø¯ Ø³Ø§Ù…Ø§Ù†Ù‡â€ŒÙ‡Ø§ÛŒ RAG Ø¨Ø§ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø§Ø² Ù…Ø¬Ù…ÙˆØ¹Ù‡â€ŒØ¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ø§Ø®ØªØµØ§ØµÛŒØŒ Ù…Ø¹ÛŒØ§Ø±Ù‡Ø§ÛŒ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ùˆ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ ØªØ­Ù„ÛŒÙ„ÛŒ.',
    uses:[
      'Ø³Ø§Ø®Øª Ùˆ Ù…Ø¯ÛŒØ±ÛŒØª Ù…Ø¬Ù…ÙˆØ¹Ù‡â€ŒØ¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ',
      'ØªÙˆÙ„ÛŒØ¯ Ù‡ÙˆØ´Ù…Ù†Ø¯ Ø³Ø¤Ø§Ù„ Ø§Ø² Ø§Ø³Ù†Ø§Ø¯',
      'Ø¢Ø²Ù…Ø§ÛŒØ´ Ù…Ø¹Ù…Ø§Ø±ÛŒâ€ŒÙ‡Ø§ÛŒ Ù…Ø®ØªÙ„Ù RAG',
      'Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ø¯Ù‚Øª Ùˆ Ú©ÛŒÙÛŒØª Ù¾Ø§Ø³Ø®â€ŒÙ‡Ø§',
      'Ù…Ù‚Ø§ÛŒØ³Ù‡ Ø¹Ù…Ù„Ú©Ø±Ø¯ Ù…Ø¹Ù…Ø§Ø±ÛŒâ€ŒÙ‡Ø§',
      'ØªØ­Ù„ÛŒÙ„ Ù†ØªØ§ÛŒØ¬ Ùˆ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ú¯Ø±Ø§ÙÛŒÚ©ÛŒ'
    ]
  },
  {
    id:'llmhub', title:'Ù…Ø±Ú©Ø² Ù…Ø¯Ù„â€ŒÙ‡Ø§ÛŒ Ø²Ø¨Ø§Ù†ÛŒ', en:'LLMHUB Â· MODEL WORKSPACE', category:'Ø¯Ø³ØªØ±Ø³ÛŒ Ø¨Ù‡ Ù…Ø¯Ù„â€ŒÙ‡Ø§', filter:'platform', icon:'boxes',
    description:'ÙØ¶Ø§ÛŒ ÛŒÚ©Ù¾Ø§Ø±Ú†Ù‡ Ø¨Ø±Ø§ÛŒ Ú©Ø§Ø± Ø¨Ø§ Ù…Ø¯Ù„â€ŒÙ‡Ø§ÛŒ Ø²Ø¨Ø§Ù†ÛŒ Ùˆ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø§Ø² Ø§Ù…Ú©Ø§Ù†Ø§Øª Ø¢Ù†â€ŒÙ‡Ø§ Ø¯Ø± ÛŒÚ© Ù…Ø­ÛŒØ· Ù…ØªÙ…Ø±Ú©Ø².',
    details:'Ø¯Ø±Ú¯Ø§Ù‡ Ù…Ø±Ú©Ø²ÛŒ ØªØ¹Ø§Ù…Ù„ Ø¨Ø§ Ù…Ø¯Ù„â€ŒÙ‡Ø§ÛŒ Ø²Ø¨Ø§Ù† Ùˆ Ø§Ù…Ú©Ø§Ù†Ø§Øª Ù…Ø±ØªØ¨Ø·Ø› Ø¯Ø³ØªØ±Ø³ÛŒ Ùˆ Ù‚Ø§Ø¨Ù„ÛŒØªâ€ŒÙ‡Ø§ Ø¨Ø± Ø§Ø³Ø§Ø³ Ø³ÛŒØ§Ø³Øªâ€ŒÙ‡Ø§ÛŒ Ø³Ø§Ù…Ø§Ù†Ù‡ Ø§ØµÙ„ÛŒ ØªØ¹ÛŒÛŒÙ† Ù…ÛŒâ€ŒØ´ÙˆØ¯.',
    uses:['Ú¯ÙØªâ€ŒÙˆÚ¯Ùˆ Ùˆ Ø¢Ø²Ù…Ø§ÛŒØ´ Ù…Ø¯Ù„â€ŒÙ‡Ø§ÛŒ Ù…ÙˆØ¬ÙˆØ¯','Ù…Ø¯ÛŒØ±ÛŒØª Ù†Ù‚Ø·Ù‡ ÙˆØ±ÙˆØ¯ Ø¨Ù‡ Ù…Ø¯Ù„â€ŒÙ‡Ø§ÛŒ Ù…Ø®ØªÙ„Ù','Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø¯Ø± Ù¾Ø±ÙˆÚ˜Ù‡â€ŒÙ‡Ø§ Ùˆ Ú©Ø§Ø±Ù‡Ø§ÛŒ Ø±ÙˆØ²Ù…Ø±Ù‡']
  },
  {
    id:'dataset', title:'Ù¾Ø§ÛŒÙ¾â€ŒÙ„Ø§ÛŒÙ† ØªÙˆÙ„ÛŒØ¯ Ø¯Ø§Ø¯Ù‡', en:'DATASET GENERATION PIPELINE', category:'ØªÙˆÙ„ÛŒØ¯ Ø¯Ø§Ø¯Ù‡', filter:'model', icon:'database',
    description:'Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒØŒ ØªÙˆÙ„ÛŒØ¯ Ùˆ Ø³Ø§Ø²Ù…Ø§Ù†â€ŒØ¯Ù‡ÛŒ Ø¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ù…ÙˆØ±Ø¯Ù†ÛŒØ§Ø² Ø¨Ø±Ø§ÛŒ Ø¢Ù…ÙˆØ²Ø´ØŒ Ø¢Ø²Ù…ÙˆÙ† Ùˆ ØªÙˆØ³Ø¹Ù‡ Ù…Ø¯Ù„â€ŒÙ‡Ø§.',
    details:'ÙØ±Ø¢ÛŒÙ†Ø¯ ØªÙ‡ÛŒÙ‡ Ùˆ Ù…Ø¯ÛŒØ±ÛŒØª Ø¯Ø§Ø¯Ù‡ Ø¨Ø±Ø§ÛŒ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø¯Ø± Ú†Ø±Ø®Ù‡ ØªÙˆØ³Ø¹Ù‡ Ùˆ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ù…Ø¯Ù„â€ŒÙ‡Ø§ÛŒ Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ.',
    uses:['ØªÙˆÙ„ÛŒØ¯ Ùˆ Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù…Ø¬Ù…ÙˆØ¹Ù‡â€ŒØ¯Ø§Ø¯Ù‡','Ø³Ø§Ø®Øª Ø¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ø¢Ù…ÙˆØ²Ø´ÛŒ Ùˆ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ','Ø¨Ø±Ø±Ø³ÛŒ Ø³Ø§Ø®ØªØ§Ø± Ùˆ Ú©ÛŒÙÛŒØª Ø¯Ø§Ø¯Ù‡']
  },
  {
    id:'gateway', title:'Ø¯Ø±Ú¯Ø§Ù‡ API Ù…Ø¯Ù„â€ŒÙ‡Ø§', en:'AI MODEL API GATEWAY', category:'Ø²ÛŒØ±Ø³Ø§Ø®Øª Ùˆ ÛŒÚ©Ù¾Ø§Ø±Ú†Ù‡â€ŒØ³Ø§Ø²ÛŒ', filter:'platform', icon:'cloud',
    description:'Ù…Ø³ÛŒØ± ÛŒÚ©Ù¾Ø§Ø±Ú†Ù‡ Ø§ØªØµØ§Ù„ Ø¨Ù‡ Ù…Ø¯Ù„â€ŒÙ‡Ø§ÛŒ Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ Ø¨Ø±Ø§ÛŒ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø¯Ø± Ù†Ø±Ù…â€ŒØ§ÙØ²Ø§Ø±Ù‡Ø§ Ùˆ Ø³Ø§Ù…Ø§Ù†Ù‡â€ŒÙ‡Ø§.',
    details:'Ù…Ø¹Ø±ÙÛŒ Ø¯Ø±Ú¯Ø§Ù‡ Ø¯Ø³ØªØ±Ø³ÛŒ Ù…Ø¨ØªÙ†ÛŒ Ø¨Ø± API Ø¨Ù‡ Ù…Ø¯Ù„â€ŒÙ‡Ø§ Ùˆ Ø³Ø±ÙˆÛŒØ³â€ŒÙ‡Ø§Ø› Ù†Ø´Ø§Ù†ÛŒ API Ùˆ Ù†Ø­ÙˆÙ‡ Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª Ø§Ø² Ø³Ø§Ù…Ø§Ù†Ù‡ Ø§ØµÙ„ÛŒ Ø¯Ø±ÛŒØ§ÙØª Ù…ÛŒâ€ŒØ´ÙˆØ¯.',
    uses:['Ø§ØªØµØ§Ù„ Ø¨Ø±Ù†Ø§Ù…Ù‡â€ŒÙ‡Ø§ Ø¨Ù‡ Ù…Ø¯Ù„â€ŒÙ‡Ø§ÛŒ Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ','Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø§Ø² Ø±Ø§Ø¨Ø·â€ŒÙ‡Ø§ÛŒ Ø¨Ø±Ù†Ø§Ù…Ù‡â€ŒÙ†ÙˆÛŒØ³ÛŒ Ø³Ø§Ø²Ú¯Ø§Ø±','ÛŒÚ©Ù¾Ø§Ø±Ú†Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø®Ø¯Ù…Ø§Øª AI Ø¯Ø± Ù…Ø­ØµÙˆÙ„Ø§Øª']
  }
];

const el = (id) => document.getElementById(id);
const faNumber = (n) => String(n).replace(/[0-9]/g, d => 'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(d)]);
const escapeHTML = (text) => String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const icon = (name, classes = 'icon') => `<svg class="${classes}" aria-hidden="true"><use href="#i-${escapeHTML(name)}"></use></svg>`;
const filterButtons = [...document.querySelectorAll('[data-filter]')];
let currentFilter = 'all';
let previousFocus = null;
let toastTimeout;
let observer;

function showToast(text) {
  const toast = el('toast');
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 4000);
}
function bindObserver(){
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.animate-reveal').forEach(item => item.classList.add('is-visible'));
    return;
  }
  observer ??= new IntersectionObserver((entries, self) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        self.unobserve(entry.target);
      }
    });
  },{threshold:0.09,rootMargin:'0px 0px 60px 0px'});
  document.querySelectorAll('.animate-reveal:not(.is-visible)').forEach(item => observer.observe(item));
}

function getMatches(){
  const search = el('serviceSearch').value.trim().toLocaleLowerCase('fa');
  return SERVICES.filter(s => {
    if (currentFilter !== 'all' && s.filter !== currentFilter) return false;
    return [s.title,s.en,s.category,s.description,s.details,...s.uses]
      .join(' ').toLocaleLowerCase('fa').includes(search);
  });
}
function renderServices(){
  const matches = getMatches();
  el('resultCaption').textContent = `${faNumber(matches.length)} Ø®Ø¯Ù…Øª ${currentFilter === 'all' ? 'Ø¯Ø± Ø§ÛŒÙ† Ù…Ø¬Ù…ÙˆØ¹Ù‡' : 'Ø¯Ø± Ø§ÛŒÙ† Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ'}`;
  el('emptyState').hidden = matches.length !== 0;
  el('serviceGrid').innerHTML = matches.map((s,index) => `
    <article class="service-card animate-reveal" style="transition-delay:${Math.min(index%4,3)*55}ms">
      <div class="card-top"><span class="card-category">${escapeHTML(s.category)}</span></div>
      <div class="card-art"><span class="art-ring"></span>${icon(s.icon)}</div>
      <h3 class="card-title">${escapeHTML(s.title)}</h3>
      <div class="card-en" dir="ltr">${escapeHTML(s.en)}</div>
      <p class="card-desc">${escapeHTML(s.description)}</p>
      <div class="card-footer"><button class="card-action" type="button" data-service="${escapeHTML(s.id)}" aria-label="Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ø¬Ø²Ø¦ÛŒØ§Øª ${escapeHTML(s.title)}">Ø¬Ø²Ø¦ÛŒØ§Øª Ø³Ø±ÙˆÛŒØ³ ${icon('arrow')}</button><span class="card-arrow">${icon('arrow-up')}</span></div>
    </article>`).join('');
  bindObserver();
}
function setFilter(next){
  currentFilter = next;
  filterButtons.forEach(button => {
    const selected = button.dataset.filter === next;
    button.classList.toggle('is-selected',selected);
    button.setAttribute('aria-pressed',String(selected));
  });
  renderServices();
}
function showService(id){
  const service = SERVICES.find(s => s.id === id);
  if (!service) return;
  previousFocus = document.activeElement;
  el('modalIcon').innerHTML = icon(service.icon);
  el('modalEnglish').textContent = service.en;
  el('modalCategory').textContent = service.category;
  el('modalTitle').textContent = service.title;
  el('modalDescription').textContent = service.details;
  el('modalFeatures').innerHTML = service.uses.map(x=>`<li>${escapeHTML(x)}</li>`).join('');
  const url = SERVICE_LINKS[service.id];
  el('modalGo').hidden = !url;
  if(url) {
    el('modalGo').href = url;
    el('modalGo').target = '_blank';
    el('modalGo').rel = 'noopener noreferrer';
    el('modalNotice').dir = 'ltr';
    el('modalNotice').textContent = url;
  } else {
    el('modalGo').removeAttribute('href');
    el('modalNotice').dir = 'rtl';
    el('modalNotice').innerHTML = icon('info')+'Ø¢Ø¯Ø±Ø³ Ø¯Ø³ØªØ±Ø³ÛŒ Ù‡Ù†ÙˆØ² Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³ØªØ› Ù¾Ø³ Ø§Ø² ØªØ£ÛŒÛŒØ¯ ØªÙˆØ³Ø· ØªÛŒÙ… ÙÙ†ÛŒ Ø§Ø¶Ø§ÙÙ‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯.';
  }
  el('serviceModal').hidden = false;
  document.body.style.overflow = 'hidden';
  el('closeModal').focus();
}
function closeService(){
  el('serviceModal').hidden = true;
  document.body.style.overflow = '';
  previousFocus?.focus();
}
function closeMobileNav(){
  el('navLinks').classList.remove('open');
  el('menuToggle').setAttribute('aria-expanded','false');
  el('menuToggle').setAttribute('aria-label','Ø¨Ø§Ø² Ú©Ø±Ø¯Ù† Ù…Ù†Ùˆ');
}

// Events â€” all intentional controls do real work.
el('serviceGrid').addEventListener('click',ev=>{
  const button = ev.target.closest('[data-service]');
  if (button) showService(button.dataset.service);
});
filterButtons.forEach(b=>b.addEventListener('click',()=>setFilter(b.dataset.filter)));
el('serviceSearch').addEventListener('input',renderServices);
el('resetFilters').addEventListener('click',()=>{el('serviceSearch').value='';setFilter('all');el('serviceSearch').focus()});
el('headerSearch').addEventListener('click',()=>{el('services').scrollIntoView({behavior:'smooth'});setTimeout(()=>el('serviceSearch').focus({preventScroll:true}),420)});
el('menuToggle').addEventListener('click',()=>{
  const isOpen = el('navLinks').classList.toggle('open');
  el('menuToggle').setAttribute('aria-expanded',String(isOpen));
  el('menuToggle').setAttribute('aria-label',isOpen?'Ø¨Ø³ØªÙ† Ù…Ù†Ùˆ':'Ø¨Ø§Ø² Ú©Ø±Ø¯Ù† Ù…Ù†Ùˆ');
});
el('navLinks').querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMobileNav));
document.querySelectorAll('[data-pending]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();showToast(a.dataset.pending)}));
document.querySelectorAll('[data-jump-filter]').forEach(a=>a.addEventListener('click',()=>{setFilter(a.dataset.jumpFilter);el('serviceSearch').value='';renderServices()}));
el('closeModal').addEventListener('click',closeService);
el('serviceModal').addEventListener('click',ev=>{if(ev.target===el('serviceModal'))closeService()});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'){
    if(!el('serviceModal').hidden){closeService();return;}
    closeMobileNav();
    if(document.activeElement===el('serviceSearch')) el('serviceSearch').blur();
  }
  if(ev.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName) && el('serviceModal').hidden){
    ev.preventDefault();el('services').scrollIntoView();el('serviceSearch').focus({preventScroll:true});
  }
  if(ev.key==='Tab'&&!el('serviceModal').hidden){
    const focusable=[...el('serviceModal').querySelectorAll('button:not([hidden]),a[href]:not([hidden])')];
    if(!focusable.length)return;
    if(ev.shiftKey&&document.activeElement===focusable[0]){focusable.at(-1).focus();ev.preventDefault()}
    else if(!ev.shiftKey&&document.activeElement===focusable.at(-1)){focusable[0].focus();ev.preventDefault()}
  }
});

function setTheme(theme){
  document.documentElement.dataset.theme=theme;
  el('themeToggle').setAttribute('aria-label',theme==='light'?'ÙØ¹Ø§Ù„ Ú©Ø±Ø¯Ù† Ø­Ø§Ù„Øª ØªØ§Ø±ÛŒÚ©':'ÙØ¹Ø§Ù„ Ú©Ø±Ø¯Ù† Ø­Ø§Ù„Øª Ø±ÙˆØ´Ù†');
  try{localStorage.setItem('ismc-services-theme',theme)}catch{}
}
try{const stored=localStorage.getItem('ismc-services-theme');if(stored==='light')setTheme('light')}catch{}
el('themeToggle').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='light'?'dark':'light'));

renderServices();
bindObserver();