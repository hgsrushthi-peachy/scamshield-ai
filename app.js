(() => {
  const EXAMPLES = {
    upi:
      "Dear Customer, you have received ₹4,999 PhonePe Cashback! Accept the UPI collect request and enter your UPI PIN within 10 minutes to receive money in your bank account: http://bit.ly/phonepe-cashback-claim",
    job:
      "PART-TIME WORK FROM HOME JOB! Earn ₹3,500 to ₹8,000 daily just by liking YouTube videos on your phone. No experience needed. Message HR on Telegram @hr_easy_earn and pay ₹999 refundable registration fee to start today!",
    lottery:
      "CONGRATULATIONS!! Your mobile number has won ₹25,00,000 in the Mega KBC Lucky Draw 2026! Click http://bit.ly/kbc-25lakh-winner immediately and pay ₹1,500 processing fee before midnight or your prize will expire."
  };

  const OFFICIAL_DOMAINS = [
    "google.com",
    "github.com",
    "wikipedia.org",
    "gov.in",
    "nic.in",
    "rbi.org.in",
    "npci.org.in",
    "sbi.co.in",
    "onlinesbi.sbi",
    "hdfcbank.com",
    "icicibank.com",
    "axisbank.com",
    "amazon.in",
    "amazon.com",
    "flipkart.com",
    "microsoft.com",
    "apple.com"
  ];

  const SHORTENER_DOMAINS = [
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "rb.gy",
    "cutt.ly",
    "is.gd",
    "ow.ly",
    "shorturl.at",
    "tiny.cc",
    "rebrand.ly"
  ];

  const RISKY_TLDS = [".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq", ".click", ".buzz", ".loan", ".win", ".vip"];

  const BRAND_SPOOF_KEYWORDS = [
    "paytm",
    "phonepe",
    "gpay",
    "googlepay",
    "upi",
    "sbi",
    "hdfc",
    "icici",
    "axis",
    "amazon",
    "flipkart",
    "kbc",
    "kyc",
    "cashback",
    "prize",
    "lottery",
    "winner",
    "claim",
    "refund",
    "reward",
    "verify"
  ];

  const messageInput = document.getElementById("messageInput");
  const checkBtn = document.getElementById("checkBtn");
  const pasteBtn = document.getElementById("pasteBtn");
  const clearBtn = document.getElementById("clearBtn");
  const inputError = document.getElementById("inputError");

  const resultSection = document.getElementById("resultSection");
  const verdictBadge = document.getElementById("verdictBadge");
  const verdictSubtitle = document.getElementById("verdictSubtitle");
  const scoreNumber = document.getElementById("scoreNumber");
  const scoreBarFill = document.getElementById("scoreBarFill");
  const reasonsList = document.getElementById("reasonsList");
  const safetyTip = document.getElementById("safetyTip");
  const exampleCards = document.querySelectorAll("[data-example]");

  function extractUrls(text) {
    const urlRegex = /(?:https?:\/\/|www\.)[^\s<>"']+|(?:\b[a-z0-9-]+\.(?:com|in|org|net|co|io|ly|gy|xyz|top|tk|ml|ga|cf|gq|click|buzz|loan|info|biz)(?:\/[^\s<>"']*)?)/gi;
    const matches = text.match(urlRegex) || [];
    return [...new Set(matches.map((u) => u.replace(/[),.!?;:]+$/, "")))];
  }

  function parseDomain(rawUrl) {
    try {
      const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      const parsed = new URL(normalized);
      return {
        hostname: parsed.hostname.toLowerCase().replace(/^www\./, ""),
        protocol: /^http:\/\//i.test(rawUrl) ? "http:" : parsed.protocol,
        hasAtSymbol: rawUrl.includes("@")
      };
    } catch {
      return null;
    }
  }

  function isOfficialDomain(hostname) {
    return OFFICIAL_DOMAINS.some(
      (official) => hostname === official || hostname.endsWith(`.${official}`)
    );
  }

  function analyzeMessage(rawText) {
    const text = rawText.trim();
    const urls = extractUrls(text);

    let score = 0;
    const riskSignals = [];

    function addRisk(points, reason, category) {
      score += points;
      riskSignals.push({ points, reason, category });
    }

    // 1. Check URLs and links
    let hasShortLink = false;
    let hasSpoofedLink = false;
    let hasUnsafeLink = false;
    let hasOfficialLink = false;

    for (const rawUrl of urls) {
      const info = parseDomain(rawUrl);
      if (!info) continue;

      const { hostname, protocol, hasAtSymbol } = info;
      if (isOfficialDomain(hostname)) {
        hasOfficialLink = true;
        continue;
      }

      if (SHORTENER_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`))) {
        hasShortLink = true;
      }

      if (RISKY_TLDS.some((tld) => hostname.endsWith(tld))) {
        hasUnsafeLink = true;
      }

      if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) || hasAtSymbol) {
        hasUnsafeLink = true;
      }

      if (BRAND_SPOOF_KEYWORDS.some((kw) => hostname.includes(kw))) {
        hasSpoofedLink = true;
      }

      if (protocol === "http:") {
        hasUnsafeLink = true;
      }
    }

    if (hasShortLink) {
      addRisk(
        32,
        "It uses a shortened web link (like bit.ly) to hide the real website address.",
        "link"
      );
    }

    if (hasSpoofedLink) {
      addRisk(
        35,
        "The link contains brand or reward words on an unofficial website address.",
        "link"
      );
    }

    if (hasUnsafeLink) {
      addRisk(
        26,
        "The link uses an unsecure (http://) or unusual domain commonly seen in phishing.",
        "link"
      );
    }

    if (!hasShortLink && !hasSpoofedLink && !hasUnsafeLink && urls.length > 0 && !hasOfficialLink) {
      addRisk(
        14,
        "It includes an external link from an unverified website.",
        "link"
      );
    }

    if (hasOfficialLink && !hasShortLink && !hasSpoofedLink) {
      score -= 10;
    }

    // 2. UPI / PIN / OTP / Bank credential traps
    const warnsNotToShare =
      /(?:never|do not|don't)\s+share\s+(?:your\s+)?(?:otp|pin|upi\s*pin|cvv|password)/i.test(text);

    // Strip standard "never/do not share OTP/PIN" disclaimers before checking for credential harvesting demands
    const textWithoutDisclaimers = text.replace(
      /(?:never|do not|don't)\s+share\s+(?:your\s+)?(?:otp|pin|upi\s*pin|cvv|password)[^.!?\n]*/gi,
      ""
    );

    const asksForPinOrCollect =
      /(?:enter|type|share|send|submit|accept).{0,35}(?:upi\s*pin|mpin|atm\s*pin|otp|cvv|password|collect\s*request)|collect\s*request.{0,35}(?:receive|claim|cashback|refund)|enter.{0,20}pin.{0,20}(?:receive|claim|get)/i.test(
        textWithoutDisclaimers
      );

    if (asksForPinOrCollect) {
      addRisk(
        45,
        "It asks you to accept a collect request or enter a UPI PIN/OTP—real refunds never need your PIN.",
        "upi"
      );
    } else if (!warnsNotToShare && /\b(?:otp|upi\s*pin|cvv|mpin|bank\s*password)\b/i.test(text)) {
      addRisk(
        28,
        "It mentions sensitive banking codes (OTP, PIN, or CVV) without official security warnings.",
        "upi"
      );
    }

    if (warnsNotToShare) {
      score -= 18;
    }

    // 3. Upfront fee / registration / processing fee
    if (
      /(?:registration|processing|joining|activation|security|verification|tax|customs)\s*(?:fee|charge|deposit|amount)|pay\s*(?:₹|rs\.?|inr)?\s*\d+/i.test(
        text
      )
    ) {
      addRisk(
        35,
        "It asks you to pay an upfront registration, processing, or verification fee.",
        "fee"
      );
    }

    // 4. Lottery / Prize / Too-good-to-be-true money bait
    if (
      /(?:congratulations|you\s*(?:have\s*)?won|winner|lucky\s*draw|lottery|jackpot|kbc|mega\s*draw|unclaimed\s*prize)/i.test(
        text
      )
    ) {
      addRisk(
        38,
        "It promises unexpected lottery or prize winnings you never entered to win.",
        "lottery"
      );
    }

    // 5. Fake Job / Easy Daily Income traps
    if (
      /(?:earn\s*(?:₹|rs\.?|inr)?\s*\d+[\s\-\u2013to]*\d*\s*(?:daily|per\s*day|weekly)|like(?:ing)?\s*(?:youtube|instagram|videos)|part[\s-]*time\s*(?:job|work)|work\s*from\s*home.{0,45}(?:telegram|whatsapp|daily|no\s*experience)|telegram\s*(?:hr|manager|channel))/i.test(
        text
      )
    ) {
      addRisk(
        38,
        "It promises unrealistic daily pay for simple tasks and pushes you to Telegram/WhatsApp.",
        "job"
      );
    }

    // 6. Urgency / Fear / Account suspension threats
    if (
      /(?:urgent|immediately|within\s*\d+\s*(?:min|minute|minutes|hour|hours|hr|hrs)|before\s*midnight|tonight|expires?\s*(?:today|soon)|last\s*chance|account\s*(?:will\s*be\s*)?(?:blocked|suspended|frozen|closed)|kyc\s*(?:pending|expired|update))/i.test(
        text
      )
    ) {
      addRisk(
        24,
        "It creates fake urgency or fear (like an expiring deadline or blocked account) to rush you.",
        "urgency"
      );
    }

    // 7. Aggressive formatting (ALL CAPS / multiple exclamation marks)
    const exclamations = (text.match(/!/g) || []).length;
    const upperWords = (text.match(/\b[A-Z]{4,}\b/g) || []).length;
    if (exclamations >= 2 || upperWords >= 3) {
      addRisk(
        10,
        "It uses flashy all-caps words and exclamation marks to grab attention.",
        "tone"
      );
    }

    // Clamp final score between 0 and 100
    score = Math.max(0, Math.min(100, Math.round(score)));

    // Keep low noise messages clean if score is very low
    if (score === 0 && urls.length === 0) {
      score = 6;
    }

    let status = "SAFE";
    let statusClass = "is-safe";
    let badgeText = "✅ SAFE";
    let subtitle = "This looks safe. No major scam signs were found, though you should always stay alert.";
    let tip = "Safety Tip: Even when a message looks safe, avoid sharing passwords or clicking unexpected links.";

    if (score >= 65) {
      status = "SCAM";
      statusClass = "is-scam";
      badgeText = "🚨 SCAM";
      subtitle = "High danger! This message shows strong signs of fraud. Do not click, reply, or pay.";
      tip = "Safety Tip: Block and delete this message immediately. Never enter your UPI PIN, OTP, or send money to claim rewards or jobs.";
    } else if (score >= 30) {
      status = "SUSPICIOUS";
      statusClass = "is-suspicious";
      badgeText = "⚠️ SUSPICIOUS";
      subtitle = "Be careful! Some parts of this message look risky. Verify before taking any action.";
      tip = "Safety Tip: Do not click the link directly. Open your official bank, shopping, or job app separately to double-check.";
    }

    // Build exactly 3 simple reasons
    const sortedRisks = [...riskSignals].sort((a, b) => b.points - a.points);
    const reasons = [];

    if (status === "SAFE") {
      if (warnsNotToShare) {
        reasons.push("It reminds you never to share your OTP or PIN, which genuine alerts do.");
      } else {
        reasons.push("It does not ask for your OTP, UPI PIN, bank details, or upfront money.");
      }

      if (urls.length === 0) {
        reasons.push("There are no suspicious, shortened, or fake lookalike links in the message.");
      } else if (hasOfficialLink) {
        reasons.push("Any link present points to a recognized official domain.");
      } else {
        reasons.push("No obvious phishing or fake reward links were detected.");
      }

      if (!sortedRisks.some((r) => r.category === "urgency")) {
        reasons.push("It does not use panic threats, fake deadlines, or unrealistic money promises.");
      } else {
        reasons.push(sortedRisks[0].reason);
      }
    } else {
      for (const item of sortedRisks) {
        if (reasons.length < 3 && !reasons.includes(item.reason)) {
          reasons.push(item.reason);
        }
      }

      const fallbackCautionReasons = [
        "Unsolicited messages offering easy money, prizes, or urgent fixes are common fraud tricks.",
        "Genuine banks and companies never force you to act through unknown links or personal chats.",
        "Always confirm independently through an official app or customer care number before responding."
      ];

      for (const fallback of fallbackCautionReasons) {
        if (reasons.length < 3 && !reasons.includes(fallback)) {
          reasons.push(fallback);
        }
      }
    }

    return {
      status,
      statusClass,
      badgeText,
      subtitle,
      score,
      reasons: reasons.slice(0, 3),
      tip
    };
  }

  function renderResult(analysis) {
    resultSection.hidden = false;
    resultSection.className = `result-card ${analysis.statusClass}`;

    verdictBadge.textContent = analysis.badgeText;
    verdictSubtitle.textContent = analysis.subtitle;
    scoreNumber.textContent = analysis.score;

    // Reset bar width first so animation replays smoothly
    scoreBarFill.style.width = "0%";
    requestAnimationFrame(() => {
      scoreBarFill.style.width = `${analysis.score}%`;
    });

    reasonsList.innerHTML = "";
    analysis.reasons.forEach((reasonText, index) => {
      const li = document.createElement("li");
      li.className = "reason-item";

      const numSpan = document.createElement("span");
      numSpan.className = "reason-num";
      numSpan.textContent = String(index + 1);

      const textSpan = document.createElement("span");
      textSpan.textContent = reasonText;

      li.appendChild(numSpan);
      li.appendChild(textSpan);
      reasonsList.appendChild(li);
    });

    safetyTip.textContent = analysis.tip;
  }

  function handleCheck() {
    const text = messageInput.value.trim();
    if (!text) {
      inputError.hidden = false;
      resultSection.hidden = true;
      messageInput.focus();
      return;
    }

    inputError.hidden = true;
    const analysis = analyzeMessage(text);
    renderResult(analysis);
  }

  checkBtn.addEventListener("click", handleCheck);

  messageInput.addEventListener("input", () => {
    if (!inputError.hidden && messageInput.value.trim()) {
      inputError.hidden = true;
    }
  });

  clearBtn.addEventListener("click", () => {
    messageInput.value = "";
    inputError.hidden = true;
    resultSection.hidden = true;
    messageInput.focus();
  });

  pasteBtn.addEventListener("click", async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const clipText = await navigator.clipboard.readText();
        if (clipText) {
          messageInput.value = clipText;
          inputError.hidden = true;
        }
      }
      messageInput.focus();
    } catch {
      messageInput.focus();
    }
  });

  exampleCards.forEach((card) => {
    card.addEventListener("click", () => {
      const type = card.getAttribute("data-example");
      const sampleText = EXAMPLES[type];
      if (!sampleText) return;

      messageInput.value = sampleText;
      inputError.hidden = true;
      const analysis = analyzeMessage(sampleText);
      renderResult(analysis);
      resultSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });

  // Expose analyzer on window for easy automated verification
  window.ScamShieldAI = { analyzeMessage };
})();
