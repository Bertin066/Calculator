// Calculator functionality
// Expressions are stored internally with plain ASCII operators
// (+ - * /) and rendered with pretty glyphs (+ − × ÷).

document.addEventListener("DOMContentLoaded", () => {
    const display = document.getElementById("display");
    const historyEl = document.getElementById("history");
    const themeToggle = document.getElementById("themeToggle");
    const themeColorMeta = document.getElementById("themeColorMeta");
    const keys = document.querySelectorAll("[data-value], [data-action]");
    const operatorBtns = document.querySelectorAll("[data-operator]");

    const OPERATORS = ["+", "-", "*", "/"];
    const GLYPHS = { "+": "+", "-": "−", "*": "×", "/": "÷" };

    let expression = "";      // canonical expression, e.g. "12.5*-3"
    let historyText = "";     // last evaluated expression, e.g. "12 + 5 ="
    let justEvaluated = false;
    let hasError = false;

    const isOperator = (ch) => OPERATORS.includes(ch);

    /* ---------- Formatting ---------- */

    // Insert thousands separators without losing leading zeros / decimals.
    function formatNumberToken(token) {
        if (/[eE]/.test(token)) {
            return Number(token).toLocaleString("en-US", { maximumFractionDigits: 12 });
        }
        const [intPart, decPart] = token.split(".");
        const grouped = (intPart || "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        return decPart !== undefined ? `${grouped}.${decPart}` : grouped;
    }

    function formatResult(value) {
        return value.toLocaleString("en-US", { maximumFractionDigits: 12 });
    }

    // "12500*.5+" -> "12,500 × 0.5 +"
    function prettyExpr(expr) {
        if (!expr) return "0";
        const tokens = expr.match(/(\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[+\-*/]/g);
        if (!tokens) return expr;
        let out = "";
        tokens.forEach((token, i) => {
            if (isOperator(token)) {
                const prev = tokens[i - 1];
                const unary = i === 0 || (prev !== undefined && isOperator(prev));
                out += (unary ? "" : " ") + GLYPHS[token] + (unary ? "" : " ");
            } else {
                out += formatNumberToken(token);
            }
        });
        return out.trim();
    }

    /* ---------- Safe evaluator (no eval) ---------- */

    function evaluate(expr) {
        const tokens = expr.match(/(\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[+\-*/]/g);
        if (!tokens || tokens.join("") !== expr) throw new Error("Invalid expression");

        let pos = 0;
        const peek = () => tokens[pos];
        const consume = () => tokens[pos++];

        function parseExpression() {
            let value = parseTerm();
            while (peek() === "+" || peek() === "-") {
                const op = consume();
                const right = parseTerm();
                value = op === "+" ? value + right : value - right;
            }
            return value;
        }

        function parseTerm() {
            let value = parseFactor();
            while (peek() === "*" || peek() === "/") {
                const op = consume();
                const right = parseFactor();
                if (op === "/") {
                    if (right === 0) throw new Error("Division by zero");
                    value /= right;
                } else {
                    value *= right;
                }
            }
            return value;
        }

        function parseFactor() {
            if (peek() === "-") { consume(); return -parseFactor(); }
            if (peek() === "+") { consume(); return parseFactor(); }
            const token = consume();
            const value = Number(token);
            if (token === undefined || Number.isNaN(value)) throw new Error("Invalid number");
            return value;
        }

        const result = parseExpression();
        if (pos !== tokens.length) throw new Error("Invalid expression");
        return result;
    }

    /* ---------- Rendering ---------- */

    function render() {
        historyEl.textContent = historyText;
        display.textContent = hasError ? "Error" : expression ? prettyExpr(expression) : "0";
        display.classList.toggle("is-error", hasError);

        // Shrink long values so the display never overflows.
        const len = display.textContent.length;
        display.style.fontSize =
            len <= 9 ? "" : len <= 13 ? "40px" : len <= 18 ? "32px" : "26px";

        // Highlight the trailing operator, e.g. the × in "5 × −".
        const trailing = !justEvaluated && !hasError ? expression.match(/[+\-*/]+$/) : null;
        const activeOp = trailing ? trailing[0][0] : null;
        operatorBtns.forEach((btn) =>
            btn.classList.toggle("is-active", btn.dataset.operator === activeOp)
        );
    }

    /* ---------- Input helpers ---------- */

    function resetAfterError() {
        if (hasError) {
            hasError = false;
            expression = "";
            justEvaluated = false;
        }
    }

    function startFreshIfEvaluated() {
        if (justEvaluated) {
            expression = "";
            historyText = "";
            justEvaluated = false;
        }
    }

    function trailingNumber() {
        const match = expression.match(/(\d+\.?\d*|\.\d+)$/);
        return match ? match[1] : "";
    }

    function inputDigit(digit) {
        resetAfterError();
        startFreshIfEvaluated();
        // Replace a lone leading zero: "0" then "5" -> "5", not "05".
        if (trailingNumber() === "0") {
            expression = expression.slice(0, -1) + digit;
        } else {
            expression += digit;
        }
        render();
    }

    function inputDot() {
        resetAfterError();
        startFreshIfEvaluated();
        const trail = trailingNumber();
        if (trail.includes(".")) return;
        expression += trail === "" ? "0." : ".";
        render();
    }

    function inputOperator(op) {
        resetAfterError();
        if (!expression) {
            if (op === "-") expression = "-";
            render();
            return;
        }
        justEvaluated = false;
        const last = expression[expression.length - 1];
        if (isOperator(last)) {
            if (expression === "-") return;
            // Allow a negative operand after × or ÷, e.g. "5 × −3".
            if (op === "-" && (last === "*" || last === "/")) {
                expression += op;
            } else {
                // Replace the trailing operator(s), e.g. "5 +" then × -> "5 ×".
                expression = expression.replace(/[+\-*/]+$/, "") + op;
            }
        } else {
            expression += op;
        }
        render();
    }

    function inputPercent() {
        resetAfterError();
        const trail = trailingNumber();
        if (!trail) return;
        justEvaluated = false;
        const value = String(parseFloat(trail) / 100);
        expression = expression.slice(0, expression.length - trail.length) + value;
        render();
    }

    function toggleSign() {
        resetAfterError();
        if (!expression) {
            expression = "-";
            render();
            return;
        }
        justEvaluated = false;
        const trail = trailingNumber();
        if (!trail) return;
        const start = expression.length - trail.length;
        const prev = expression[start - 1];
        const prevPrev = expression[start - 2];
        if (prev === "-" && (start - 1 === 0 || isOperator(prevPrev))) {
            // Unary minus before the number: remove it.
            expression = expression.slice(0, start - 1) + expression.slice(start);
        } else if (prev === undefined || isOperator(prev)) {
            expression = expression.slice(0, start) + "-" + expression.slice(start);
        } else {
            expression = "-" + expression;
        }
        render();
    }

    function backspace() {
        if (hasError || justEvaluated) {
            hasError = false;
            expression = "";
            justEvaluated = false;
        } else {
            expression = expression.slice(0, -1);
        }
        render();
    }

    function clearAll() {
        expression = "";
        historyText = "";
        justEvaluated = false;
        hasError = false;
        render();
    }

    function calculate() {
        resetAfterError();
        const exprToEval = expression.replace(/[+\-*/]+$/, "");
        if (!exprToEval || exprToEval === "-") return;
        try {
            const result = evaluate(exprToEval);
            if (!Number.isFinite(result)) throw new Error("Invalid result");
            historyText = prettyExpr(exprToEval) + " =";
            expression = String(Number(result.toPrecision(12)));
            justEvaluated = true;
        } catch (error) {
            historyText = prettyExpr(exprToEval) + " =";
            expression = "";
            justEvaluated = false;
            hasError = true;
        }
        render();
    }

    /* ---------- Button wiring ---------- */

    function handleAction(action, operator) {
        switch (action) {
            case "clear": clearAll(); break;
            case "backspace": backspace(); break;
            case "percent": inputPercent(); break;
            case "sign": toggleSign(); break;
            case "operator": inputOperator(operator); break;
            case "equals": calculate(); break;
        }
    }

    keys.forEach((btn) => {
        btn.addEventListener("click", (event) => {
            if (btn.dataset.value !== undefined) {
                if (btn.dataset.value === ".") inputDot();
                else inputDigit(btn.dataset.value);
            } else {
                handleAction(btn.dataset.action, btn.dataset.operator);
            }
            // Avoid the button keeping focus after a mouse/touch tap,
            // which would make Space/Enter re-trigger it while typing.
            if (event.detail !== 0) btn.blur();
        });
    });

    /* ---------- Keyboard support ---------- */

    function flashButton(selector) {
        const btn = document.querySelector(selector);
        if (!btn) return;
        btn.classList.add("is-pressed");
        setTimeout(() => btn.classList.remove("is-pressed"), 130);
    }

    window.addEventListener("keydown", (event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const { key } = event;

        if (/^[0-9]$/.test(key)) {
            inputDigit(key);
            flashButton(`[data-value="${key}"]`);
        } else if (key === "." || key === ",") {
            inputDot();
            flashButton('[data-value="."]');
        } else if (key === "+" || key === "-" || key === "*" || key === "/" || key === "x" || key === "X") {
            const op = key === "x" || key === "X" ? "*" : key;
            if (key === "/") event.preventDefault(); // stop Firefox quick-find
            inputOperator(op);
            flashButton(`[data-operator="${op}"]`);
        } else if (key === "Enter" || key === "=") {
            event.preventDefault();
            calculate();
            flashButton('[data-action="equals"]');
        } else if (key === "Backspace") {
            event.preventDefault();
            backspace();
            flashButton('[data-action="backspace"]');
        } else if (key === "Escape" || key === "Delete") {
            clearAll();
            flashButton('[data-action="clear"]');
        } else if (key === "%") {
            inputPercent();
            flashButton('[data-action="percent"]');
        }
    });

    /* ---------- Theme toggle ---------- */

    function setTheme(theme) {
        document.documentElement.dataset.theme = theme;
        const isLight = theme === "light";
        themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
        themeToggle.setAttribute("aria-pressed", String(isLight));
        if (themeColorMeta) themeColorMeta.content = isLight ? "#f2f4f7" : "#0b0d12";
        try {
            localStorage.setItem("calculator-theme", theme);
        } catch (e) { /* storage unavailable (e.g. private mode) */ }
    }

    let savedTheme = "dark";
    try {
        savedTheme = localStorage.getItem("calculator-theme") || "dark";
    } catch (e) { /* fall back to dark */ }
    setTheme(savedTheme === "light" ? "light" : "dark");

    themeToggle.addEventListener("click", () => {
        setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
    });

    render();
});
