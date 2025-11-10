import React, { useEffect, useState } from "react";
import DOMPurify from "dompurify";

const cleanModelHtml = (html) => {
  if (!html) return "";

  let cleaned = html.trim();

  // ✅ 1. Decode escaped HTML entities (&lt;div&gt; → <div>)
  const textarea = document.createElement("textarea");
  textarea.innerHTML = cleaned;
  cleaned = textarea.value;

  // ✅ 2. Trim everything before the first < and after the last >
  const firstTag = cleaned.indexOf("<");
  const lastTag = cleaned.lastIndexOf(">");
  if (firstTag !== -1 && lastTag !== -1 && lastTag > firstTag) {
    cleaned = cleaned.slice(firstTag, lastTag + 1);
  }

  // ✅ 3. Sanitize the HTML (security)
  cleaned = DOMPurify.sanitize(cleaned);

  return cleaned;
};

const NoteDisplay = ({ htmlContent, instant = false, onDone }) => {
  const [displayed, setDisplayed] = useState("");

  useEffect(() => {
    if (!htmlContent) return;

    // ✅ Clean & secure the model output
    const safeHtml = cleanModelHtml(htmlContent);

    // ✅ If instant, render immediately
    if (instant) {
      setDisplayed(safeHtml);
      if (onDone) onDone();
      return;
    }

    // ✅ Otherwise, render with typing animation
    let i = 0;
    const interval = setInterval(() => {
      setDisplayed(safeHtml.slice(0, i));
      i++;
      
      if (i > safeHtml.length) {
        clearInterval(interval);
        if (onDone) onDone();
      }
    }, 5); // Typing speed (5ms per char)

    return () => clearInterval(interval);
  }, [htmlContent, instant, onDone]);

  return (
    // 🎨 CSS Update: Ensuring the rendered HTML content is visible in dark mode
    <>
    
    <div className="bg-amber-50 text-black">
         <div className="transition-all duration-500 max-w-4xl mx-auto leading-relaxed p-4  text-gray-200">
      <div
        className="max-w-4xl mx-auto leading-relaxed"
        dangerouslySetInnerHTML={{ __html: displayed }}
      />
    </div>
    </div>
    </>
  );
};

export default NoteDisplay;