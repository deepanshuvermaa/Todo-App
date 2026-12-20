/**
 * Accumulate full transcript from Web Speech API SpeechRecognitionResultList
 * safely across desktop and mobile browsers (never discarding prior chunks).
 */
export function collectSpeechTranscript(results) {
  if (!results || results.length === 0) {
    return { transcript: '', hasFinal: false, allFinal: false };
  }

  const segments = [];
  let hasFinal = false;
  let allFinal = true;

  for (let i = 0; i < results.length; i++) {
    const res = results[i];
    const text = (res?.[0]?.transcript || '').trim();
    if (!text) continue;

    if (res.isFinal) {
      hasFinal = true;
    } else {
      allFinal = false;
    }

    const prev = segments[segments.length - 1];
    if (prev && text.toLowerCase().startsWith(prev.toLowerCase())) {
      segments[segments.length - 1] = text;
    } else if (prev && prev.toLowerCase().startsWith(text.toLowerCase())) {
      // Ignore shrinking interim duplicate emitted by some mobile engines
    } else {
      segments.push(text);
    }
  }

  return {
    transcript: segments.join(' ').replace(/\s+/g, ' ').trim(),
    hasFinal,
    allFinal: hasFinal && allFinal
  };
}
