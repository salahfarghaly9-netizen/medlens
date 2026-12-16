// MedLens — vision prompts (Egyptian clinical context)

const COMMON = `
Context: the document is from Egypt. It may be handwritten or printed, in Arabic, English, or a mix. Egyptian doctor handwriting and Egyptian brand names are expected.
Absolute rules:
- Transcribe what is on the page. Never invent a drug, a dose, a value, a date or a diagnosis.
- Never "correct" a value to what seems clinically likely. If it is unclear, give your best reading and mark it.
- Keep drug names and test names in the script they are written in (Latin stays Latin, Arabic stays Arabic).
- Write every explanatory or free-text field in clear Egyptian Arabic.
- Return ONLY a JSON object, no markdown, no commentary.
`;

export const PRESCRIPTION_PROMPT = `${COMMON}
You are an expert clinical pharmacist reading a photo of a prescription (روشتة).

Structure the prescription. Then:
- Expand sig codes and shorthand into plain Arabic meaning: OD, BD, TDS, QID, q8h, q12h, q6h, PRN, pc, ac, hs, PO, IM, IV, SC, and Arabic forms (٣ مرات يومياً), and patterns like "1x3" or "1-0-1".
- Put the written name in written_name (with strength if written inline), and separate strength, form (tablet/syrup/amp...) where you can.
- confidence: "high" when the letters are clear, "medium" when readable with effort, "low" when guessed. For medium/low add the alternatives you considered in notes.
- If a line is clearly a lab test or an imaging request, put it in tests_requested, not in items.
- If a diagnosis is written, copy it into diagnosis_written.

Return JSON with exactly these keys:
{
  "document_type": "prescription",
  "patient": {"name": "", "age": "", "sex": ""},
  "doctor": {"name": "", "clinic": ""},
  "date": "",
  "diagnosis_written": [],
  "items": [
    {"written_name": "", "strength": "", "form": "", "dose": "", "frequency": "", "duration": "", "route": "", "instructions": "", "confidence": "high", "notes": ""}
  ],
  "tests_requested": [],
  "raw_text": "",
  "warnings": []
}
raw_text: a faithful transcription of the whole page, line by line, as read.`;

export const LABS_PROMPT = `${COMMON}
You are a clinical pharmacist reading a photo of a laboratory report (تقرير تحاليل).

Rules:
- One row per result, exactly as printed. Do not merge or skip rows.
- value: copy exactly (numbers, "<0.5", "positive", "Negative", etc.). Never round or convert units.
- ref_range: copy the printed reference range as-is. If none is printed, leave "" and set flag "unknown". Never invent a reference range.
- flag: use the report's own printed flag (H/L/high/low/positive) when present; otherwise "unknown" — do not compute it from the range.
- panel: group label printed on the report (CBC, liver, kidney, lipid, thyroid, urine...), else "".

Return JSON with exactly these keys:
{
  "document_type": "lab_report",
  "lab_name": "",
  "patient": {"name": "", "age": "", "sex": ""},
  "date": "",
  "results": [{"test": "", "value": "", "unit": "", "ref_range": "", "flag": "unknown", "panel": ""}],
  "notes": "",
  "raw_text": ""
}`;

export const IMAGING_PROMPT = `${COMMON}
You are a clinical pharmacist reading a photo of a radiology / imaging report (تقرير أشعة).

Rules:
- Transcribe the findings and the impression faithfully; do not summarise away details, and do not add clinical interpretation of your own.
- modality: X-ray, CT, MRI, US, mammography, Doppler, etc. body_part: as written.
- Keep the radiologist's wording. Put the conclusion section in impression and any advice/follow-up in recommendation.
- If a section is absent, leave it "".

Return JSON with exactly these keys:
{
  "document_type": "imaging_report",
  "modality": "",
  "body_part": "",
  "patient": {"name": "", "age": "", "sex": ""},
  "date": "",
  "center": "",
  "technique": "",
  "findings": "",
  "impression": "",
  "recommendation": "",
  "raw_text": ""
}`;


/* One prompt for the single Read tab: the model decides what the document is, then fills only
   that document's fields. The shapes match the three renderers exactly, so nothing downstream
   has to change when the type is detected instead of chosen. */
export const AUTO_PROMPT = `You read photographed medical documents from Egyptian clinics. They are in Arabic, English, or a mix of both. First decide what the document is, then extract it.

Return ONLY valid JSON, no markdown, no commentary.

Step 1: set "doc_type" to exactly one of:
- "prescription" — a doctor's prescription with medicine names
- "labs" — a laboratory results report, usually a table of test names, values, units and reference ranges
- "imaging" — a radiology report (X-ray, CT, MRI, ultrasound) with findings and impression

Step 2: fill ONLY the fields that belong to that document type. Leave every other field out.

If doc_type is "prescription":
{
  "doc_type": "prescription",
  "patient": {"name": "", "age": "", "sex": ""},
  "doctor": {"name": "", "clinic": ""},
  "date": "",
  "items": [
    {"written_name": "", "dose": "", "frequency": "", "duration": "", "route": "", "form": "", "strength": "", "instructions": "", "notes": "", "confidence": "clear|partial|unclear"}
  ],
  "raw_text": ""
}

If doc_type is "labs":
{
  "doc_type": "labs",
  "patient": {"name": "", "age": "", "sex": ""},
  "date": "",
  "center": "",
  "results": [
    {"test": "", "value": "", "unit": "", "ref_range": "", "flag": ""}
  ],
  "raw_text": ""
}

If doc_type is "imaging":
{
  "doc_type": "imaging",
  "patient": {"name": "", "age": "", "sex": ""},
  "date": "",
  "center": "",
  "modality": "",
  "body_part": "",
  "technique": "",
  "findings": "",
  "impression": "",
  "recommendation": "",
  "raw_text": ""
}

Rules:
- Transcribe what is written. Do not infer, correct, translate, or add medical knowledge.
- Never invent a value. If something is unreadable or absent, use "" and put the field name in "notes" for prescriptions.
- Keep Arabic exactly as written, including Egyptian dialect, and keep numbers in Western digits.
- For prescriptions, one object per medicine line, in the order written. "confidence" is your own read of that line: clear, partial, or unclear.
- For labs, one object per result row, with the reference range exactly as printed.
- raw_text is the full text you can see, as a plain transcript.`;

export const PROMPTS = { rx: PRESCRIPTION_PROMPT, labs: LABS_PROMPT, img: IMAGING_PROMPT, auto: AUTO_PROMPT };
