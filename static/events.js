/* 名言打字机效果 */

const quotes = [
    { text: "行动是成功的阶梯，行动越多，登得越高。", author: "拿破仑·希尔" },
    { text: "每一个不曾起舞的日子，都是对生命的辜负。", author: "尼采" },
    { text: "要么你主宰生活，要么生活主宰你。", author: "吉姆·罗恩" },
    { text: "生命不止，奋斗不息。", author: "卡莱尔" },
    { text: "成功不是将来才有的，而是从决定去做的那一刻起，持续累积而成。", author: "佚名" },
    { text: "即使跌倒一百次，也要一百零一次地站起来。", author: "张海迪" },
    { text: "时间就像一张网，你撒在哪里，收获就在哪里。", author: "佚名" },
    { text: "学习是进步的源泉，思考是进步的阶梯。", author: "佚名" },
    { text: "不积跬步，无以至千里；不积小流，无以成江海。", author: "荀子" },
    { text: "路漫漫其修远兮，吾将上下而求索。", author: "屈原" },
    { text: "宝剑锋从磨砺出，梅花香自苦寒来。", author: "佚名" },
    { text: "人生没有彩排，每一天都是现场直播。", author: "佚名" },
    { text: "你的时间有限，不要浪费于重复别人的生活。", author: "乔布斯" },
    { text: "只有极其努力，才能看起来毫不费力。", author: "佚名" },
    { text: "自律给我自由。", author: "佚名" },
    { text: "今天比昨天进步一点点，就是最大的成功。", author: "佚名" },
    { text: "种一棵树最好的时间是十年前，其次是现在。", author: "佚名" },
    { text: "星光不问赶路人，时光不负有心人。", author: "佚名" },
    { text: "生活原本沉闷，但跑起来就有风。", author: "佚名" },
    { text: "半山腰太挤了，我们山顶见。", author: "佚名" }
];

let quoteIndex = 0;
let charIndex = 0;
let isDeleting = false;
let typingTimeout;

function initQuoteTyping() {
    const quoteContainer = document.querySelector(".quote-container");
    if (!quoteContainer) return;

    const quote = quotes[quoteIndex];
    const quoteText = quoteContainer.querySelector(".quote-text");
    const quoteAuthor = quoteContainer.querySelector(".quote-author");

    let displayText;
    if (isDeleting) {
        displayText = quote.text.substring(0, charIndex);
        charIndex--;
    } else {
        displayText = quote.text.substring(0, charIndex + 1);
        charIndex++;
    }

    quoteText.innerHTML = displayText + '<span class="cursor"></span>';

    if (isDeleting && charIndex === 0) {
        isDeleting = false;
        quoteIndex = (quoteIndex + 1) % quotes.length;
        quoteAuthor.style.opacity = "0";
        typingTimeout = setTimeout(typeQuote, 500);
    } else if (!isDeleting && charIndex === quote.text.length) {
        quoteText.innerHTML = displayText;
        quoteAuthor.textContent = quote.author;
        quoteAuthor.style.opacity = "1";
        isDeleting = true;
        typingTimeout = setTimeout(typeQuote, 4000);
    } else {
        let delay = isDeleting ? 20 : (charIndex === quote.text.length ? 1000 : 80);
        typingTimeout = setTimeout(typeQuote, delay);
    }
}

function typeQuote() {
    initQuoteTyping();
}

/* 事件处理程序 */

const input = document.getElementById("text-input");

function addTodoItem() {
    let text = input.value.trim();
    if (text) {
        todoItems.addItem(text);
        input.value = "";
        input.focus();
    } else {
        shakeInput();
    }
}

function shakeInput() {
    input.style.animation = "shake 0.5s ease";
    input.style.borderColor = "#e74c3c";
    setTimeout(() => {
        input.style.animation = "";
        input.style.borderColor = "#e0e0e0";
    }, 500);
}

function inputSubmit(e) {
    if (e.key === "Enter") {
        addTodoItem();
    } else if (e.key === "Escape") {
        input.blur();
    }
}

function handleKeyboardShortcuts(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        input.focus();
    }

    if ((e.ctrlKey || e.metaKey) && e.key === "n") {
        e.preventDefault();
        input.focus();
    }

    if (e.key === "?" && !input.matches(":focus")) {
        showShortcuts();
    }
}

function showShortcuts() {
    alert(`键盘快捷键:
- Enter: 添加待办事项
- Escape: 取消输入
- Ctrl+N: 聚焦输入框
- ?: 显示此帮助
- 双击项目: 编辑`);
}

// 添加抖动动画样式
const style = document.createElement("style");
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-10px); }
        40% { transform: translateX(10px); }
        60% { transform: translateX(-10px); }
        80% { transform: translateX(10px); }
    }
`;
document.head.appendChild(style);

/* 绑定事件处理程序 */

document.getElementById("add-button").addEventListener("click", addTodoItem);
input.addEventListener("keydown", inputSubmit);
document.addEventListener("keydown", handleKeyboardShortcuts);

// 输入框聚焦时清除提示
input.addEventListener("focus", function() {
    this.placeholder = "输入您的待办事项...";
});

input.addEventListener("blur", function() {
    this.placeholder = "输入您的待办事项以添加到列表...";
});

// 初始化名言打字机效果
document.addEventListener("DOMContentLoaded", function() {
    setTimeout(typeQuote, 1000);
});