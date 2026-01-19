/* Todo 列表项的单例数据对象 */

let todoItems = (function () {
    // 初始化数据成员
    let itemsList = {};
    let currentId = 0;
    // 获取 DOM
    let ongoingItemsDom = document.getElementById("ongoing-items");
    let completedItemsDom = document.getElementById("completed-items");
    // 统计信息 DOM
    let statsDom = null;
    // 标签列表
    let tagsList = [];
    // 当前过滤状态
    let currentFilter = {
        type: "all", // all, ongoing, completed
        tag: null,
        keyword: ""
    };

    // 标签颜色映射
    const tagColors = {
        work: { bg: "#e74c3c", text: "white" },
        personal: { bg: "#3498db", text: "white" },
        shopping: { bg: "#27ae60", text: "white" },
        health: { bg: "#9b59b6", text: "white" },
        learning: { bg: "#f39c12", text: "white" },
        other: { bg: "#95a5a6", text: "white" }
    };

    // 生成新的 Item DOM
    let newItemDom = function (text, id, options = {}) {
        const { priority = "medium", deadline = null, tags = [] } = options;
        let dom = document.createElement("div");
        dom.className = `todo-item priority-${priority}`;
        dom.dataset.id = id;
        dom.dataset.priority = priority;

        let deadlineHtml = "";
        if (deadline) {
            const date = new Date(deadline);
            const isOverdue = date < new Date() && !itemsList[id]?.completed;
            deadlineHtml = `<span class="deadline ${isOverdue ? "overdue" : ""}">📅 ${formatDate(deadline)}</span>`;
        }

        let tagsHtml = tags.map(tag => {
            const color = tagColors[tag.toLowerCase()] || tagColors.other;
            return `<span class="tag" style="background: ${color.bg}; color: ${color.text}">${tag}</span>`;
        }).join("");

        dom.innerHTML = `
            <div class="item-main">
                <input type="checkbox" name="todo" id="todo-${id}">
                <div class="item-content">
                    <label class="item-text">${escapeHtml(text)}</label>
                    <div class="item-meta">
                        ${deadlineHtml}
                        <div class="tags">${tagsHtml}</div>
                    </div>
                </div>
            </div>
            <div class="item-right">
                <span class="button edit-button" title="编辑"></span>
                <span class="button deadline-button" title="设置截止日期"></span>
                <span class="button tag-button" title="添加标签"></span>
                <span class="button priority-button" data-priority="${priority}" title="优先级"></span>
                <span class="button delete-button"></span>
            </div>
        `;

        // 绑定事件
        dom.querySelector(".delete-button").addEventListener("click", (e) => {
            e.stopPropagation();
            todoItems.deleteItem(id);
        });

        dom.querySelector(".edit-button").addEventListener("click", (e) => {
            e.stopPropagation();
            todoItems.editItem(id);
        });

        dom.querySelector(".deadline-button").addEventListener("click", (e) => {
            e.stopPropagation();
            todoItems.setDeadline(id);
        });

        dom.querySelector(".tag-button").addEventListener("click", (e) => {
            e.stopPropagation();
            todoItems.addTag(id);
        });

        dom.querySelector(".priority-button").addEventListener("click", (e) => {
            e.stopPropagation();
            todoItems.cyclePriority(id);
        });

        dom.querySelector("input[type='checkbox']").addEventListener("change", () => {
            setTimeout(() => {
                if (dom.querySelector("input[type='checkbox']").checked) {
                    todoItems.completeItem(id);
                }
            }, 100);
        });

        dom.querySelector(".item-text").addEventListener("dblclick", () => {
            todoItems.editItem(id);
        });

        return dom;
    };

    // 格式化日期
    let formatDate = function(dateStr) {
        const date = new Date(dateStr);
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (dateStr === tomorrow.toISOString().split("T")[0]) {
            return "明天";
        } else if (dateStr === now.toISOString().split("T")[0]) {
            return "今天";
        } else {
            return `${date.getMonth() + 1}/${date.getDate()}`;
        }
    };

    // HTML 转义
    let escapeHtml = function(text) {
        const div = document.createElement("div");
        div.textContent = text;
        return div.innerHTML;
    };

    // 更新统计信息
    let updateStats = function() {
        if (!statsDom) return;
        let total = Object.keys(itemsList).length;
        let completed = Object.values(itemsList).filter(item => item && item.completed).length;
        let ongoing = total - completed;

        statsDom.innerHTML = `
            <div class="stats">
                <span class="stat-item">总计: ${total}</span>
                <span class="stat-item ongoing">进行中: ${ongoing}</span>
                <span class="stat-item completed">已完成: ${completed}</span>
            </div>
        `;
    };

    // 更新标签显示
    let updateTagsDisplay = function() {
        const tagsContainer = document.querySelector(".tags-filter");
        if (tagsContainer) {
            renderTagFilters();
        }
    };

    // 渲染标签过滤器
    let renderTagFilters = function() {
        const container = document.querySelector(".tags-filter");
        if (!container) return;

        const usedTags = [...new Set(
            Object.values(itemsList)
                .filter(item => item && item.tags)
                .flatMap(item => item.tags)
        )];

        let html = `<button class="filter-btn ${currentFilter.tag === null ? "active" : ""}" data-tag="">全部</button>`;
        usedTags.forEach(tag => {
            const color = tagColors[tag.toLowerCase()] || tagColors.other;
            html += `<button class="filter-btn ${currentFilter.tag === tag ? "active" : ""}" data-tag="${tag}" style="--tag-color: ${color.bg}">${tag}</button>`;
        });

        container.innerHTML = html;

        container.querySelectorAll(".filter-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                currentFilter.tag = btn.dataset.tag || null;
                renderTagFilters();
                filterItems();
            });
        });
    };

    // 过滤项目
    let filterItems = function() {
        Object.values(itemsList).forEach(item => {
            if (!item || !item.dom) return;

            let show = true;

            // 按状态过滤
            if (currentFilter.type === "ongoing" && item.completed) show = false;
            if (currentFilter.type === "completed" && !item.completed) show = false;

            // 按标签过滤
            if (currentFilter.tag && (!item.tags || !item.tags.includes(currentFilter.tag))) {
                show = false;
            }

            // 按关键词过滤
            if (currentFilter.keyword && !item.text.toLowerCase().includes(currentFilter.keyword.toLowerCase())) {
                show = false;
            }

            item.dom.style.display = show ? "" : "none";
        });
    };

    // 添加 Todo 项目
    let addItem = function(text, id = currentId, isInit = false, options = {}) {
        const { priority = "medium", deadline = null, tags = [] } = options;
        let dom = newItemDom(text, id, { priority, deadline, tags });

        itemsList[id] = {
            text,
            dom,
            completed: false,
            priority,
            deadline,
            tags
        };

        if (options.isCompleted) {
            completedItemsDom.appendChild(dom);
            itemsList[id].completed = true;
            dom.querySelector("input[type='checkbox']").setAttribute("disabled", "disabled");
            dom.querySelector("input[type='checkbox']").setAttribute("checked", "checked");
            dom.querySelector(".delete-button").classList.add("completed");
            dom.classList.add("completed");
        } else {
            ongoingItemsDom.appendChild(dom);
        }

        updateStats();
        updateTagsDisplay();

        if (isInit) return;

        window.localStorage.setItem(id.toString(), JSON.stringify({
            text,
            completed: false,
            priority,
            deadline,
            tags
        }));
        window.localStorage.setItem("count", id);
        currentId++;

        // 添加入口动画
        dom.style.opacity = "0";
        dom.style.transform = "translateY(-10px)";
        requestAnimationFrame(() => {
            dom.style.transition = "all 0.3s ease";
            dom.style.opacity = "1";
            dom.style.transform = "translateY(0)";
        });
    };

    // 删除 Todo 项目
    let deleteItem = function(id) {
        if (!itemsList[id]) return;

        let dom = itemsList[id].dom;
        dom.style.opacity = "0";
        dom.style.transform = "translateX(20px) scale(0.8)";

        setTimeout(() => {
            if (itemsList[id].completed) {
                completedItemsDom.removeChild(dom);
            } else {
                ongoingItemsDom.removeChild(dom);
            }
            itemsList[id] = null;
            window.localStorage.removeItem(id.toString());

            let hasItems = Object.values(itemsList).some(item => item !== null);
            if (!hasItems) {
                window.localStorage.removeItem("count");
                currentId = 0;
            }
            updateStats();
            updateTagsDisplay();
        }, 200);
    };

    // 完成 Todo 项目
    let completeItem = function(id) {
        if (!itemsList[id] || itemsList[id].completed) return;

        itemsList[id].completed = true;
        let dom = itemsList[id].dom;

        dom.style.opacity = "0";
        dom.style.transform = "translateX(20px)";

        setTimeout(() => {
            ongoingItemsDom.removeChild(dom);
            dom.querySelector("input[type='checkbox']").setAttribute("disabled", "disabled");
            dom.querySelector("input[type='checkbox']").setAttribute("checked", "checked");
            dom.querySelector(".delete-button").classList.add("completed");
            dom.querySelectorAll(".button").forEach(btn => {
                if (!btn.classList.contains("delete-button")) {
                    btn.style.display = "none";
                }
            });
            dom.classList.add("completed");
            completedItemsDom.appendChild(dom);

            dom.style.opacity = "0";
            dom.style.transform = "translateX(0)";
            requestAnimationFrame(() => {
                dom.style.transition = "all 0.3s ease";
                dom.style.opacity = "1";
            });

            window.localStorage.setItem(id.toString(), JSON.stringify({
                text: itemsList[id].text,
                completed: true,
                priority: itemsList[id].priority,
                deadline: itemsList[id].deadline,
                tags: itemsList[id].tags
            }));
            updateStats();
        }, 200);
    };

    // 编辑 Todo 项目
    let editItem = function(id) {
        if (!itemsList[id]) return;

        let item = itemsList[id];
        let label = item.dom.querySelector(".item-text");
        let currentText = item.text;

        let input = document.createElement("input");
        input.type = "text";
        input.value = currentText;
        input.className = "edit-input";

        input.addEventListener("blur", function() {
            let newText = this.value.trim();
            if (newText && newText !== currentText) {
                item.text = newText;
                label.textContent = newText;
                window.localStorage.setItem(id.toString(), JSON.stringify({
                    text: newText,
                    completed: item.completed,
                    priority: item.priority,
                    deadline: item.deadline,
                    tags: item.tags
                }));
            }
            label.style.display = "";
            this.remove();
        });

        input.addEventListener("keydown", function(e) {
            if (e.key === "Enter") {
                this.blur();
            } else if (e.key === "Escape") {
                label.style.display = "";
                this.remove();
            }
        });

        label.style.display = "none";
        label.parentNode.insertBefore(input, label);
        input.focus();
        input.select();
    };

    // 设置截止日期
    let setDeadline = function(id) {
        if (!itemsList[id] || itemsList[id].completed) return;

        let item = itemsList[id];
        let deadlineInput = document.createElement("input");
        deadlineInput.type = "date";
        deadlineInput.className = "deadline-input";

        if (item.deadline) {
            deadlineInput.value = item.deadline;
        }

        let metaDiv = item.dom.querySelector(".item-meta");
        let existingDeadline = metaDiv.querySelector(".deadline");
        if (existingDeadline) {
            existingDeadline.style.display = "none";
        }

        metaDiv.appendChild(deadlineInput);
        deadlineInput.focus();
        deadlineInput.showPicker();

        deadlineInput.addEventListener("change", function() {
            let newDeadline = this.value;
            item.deadline = newDeadline;

            if (newDeadline) {
                const date = new Date(newDeadline);
                const isOverdue = date < new Date();
                let deadlineHtml = `<span class="deadline ${isOverdue ? "overdue" : ""}">📅 ${formatDate(newDeadline)}</span>`;
                if (existingDeadline) {
                    existingDeadline.outerHTML = deadlineHtml;
                } else {
                    metaDiv.insertAdjacentHTML("afterbegin", deadlineHtml);
                }
            } else if (existingDeadline) {
                existingDeadline.remove();
            }

            window.localStorage.setItem(id.toString(), JSON.stringify({
                text: item.text,
                completed: item.completed,
                priority: item.priority,
                deadline: newDeadline,
                tags: item.tags
            }));

            this.remove();
        });

        deadlineInput.addEventListener("blur", function() {
            if (!this.value && existingDeadline) {
                existingDeadline.style.display = "";
            }
            this.remove();
        });
    };

    // 添加标签
    let addTag = function(id) {
        if (!itemsList[id] || itemsList[id].completed) return;

        let item = itemsList[id];
        const availableTags = Object.keys(tagColors);
        const currentTags = item.tags || [];

        let tagOptions = availableTags.filter(t => !currentTags.includes(t));

        if (tagOptions.length === 0) {
            alert("已添加所有可用标签！");
            return;
        }

        let tagHtml = `
            <div class="tag-selector">
                <p>选择标签:</p>
                <div class="tag-options">
                    ${tagOptions.map(tag => {
                        const color = tagColors[tag];
                        return `<button class="tag-option" data-tag="${tag}" style="background: ${color.bg}; color: ${color.text}">${tag}</button>`;
                    }).join("")}
                    <button class="tag-option custom-tag" style="background: #95a5a6; color: white">自定义</button>
                </div>
                <button class="remove-tag-btn">移除所有标签</button>
            </div>
        `;

        let selector = document.createElement("div");
        selector.className = "tag-selector-overlay";
        selector.innerHTML = tagHtml;
        document.body.appendChild(selector);

        selector.querySelectorAll(".tag-option:not(.custom-tag)").forEach(btn => {
            btn.addEventListener("click", () => {
                const tag = btn.dataset.tag;
                item.tags = [...(item.tags || []), tag];
                updateItemTags(id);
                selector.remove();
            });
        });

        selector.querySelector(".custom-tag").addEventListener("click", () => {
            const customTag = prompt("请输入自定义标签名称:");
            if (customTag && customTag.trim()) {
                item.tags = [...(item.tags || []), customTag.trim()];
                updateItemTags(id);
            }
            selector.remove();
        });

        selector.querySelector(".remove-tag-btn").addEventListener("click", () => {
            item.tags = [];
            updateItemTags(id);
            selector.remove();
        });

        selector.addEventListener("click", (e) => {
            if (e.target === selector) {
                selector.remove();
            }
        });
    };

    // 更新项目标签显示
    let updateItemTags = function(id) {
        if (!itemsList[id]) return;

        let item = itemsList[id];
        let tagsContainer = item.dom.querySelector(".tags");
        let tags = item.tags || [];

        let tagsHtml = tags.map(tag => {
            const color = tagColors[tag.toLowerCase()] || tagColors.other;
            return `<span class="tag" style="background: ${color.bg}; color: ${color.text}">${tag}</span>`;
        }).join("");

        tagsContainer.innerHTML = tagsHtml;

        window.localStorage.setItem(id.toString(), JSON.stringify({
            text: item.text,
            completed: item.completed,
            priority: item.priority,
            deadline: item.deadline,
            tags: item.tags
        }));

        updateTagsDisplay();
    };

    // 循环切换优先级
    let cyclePriority = function(id) {
        if (!itemsList[id] || itemsList[id].completed) return;

        const priorities = ["low", "medium", "high"];
        let currentPriority = itemsList[id].priority;
        let newIndex = (priorities.indexOf(currentPriority) + 1) % priorities.length;
        let newPriority = priorities[newIndex];

        itemsList[id].priority = newPriority;
        itemsList[id].dom.className = `todo-item priority-${newPriority}`;
        itemsList[id].dom.dataset.priority = newPriority;

        window.localStorage.setItem(id.toString(), JSON.stringify({
            text: itemsList[id].text,
            completed: itemsList[id].completed,
            priority: newPriority,
            deadline: itemsList[id].deadline,
            tags: itemsList[id].tags
        }));
    };

    // 清除已完成
    let clearCompleted = function() {
        const completed = Object.entries(itemsList)
            .filter(([_, item]) => item && item.completed)
            .map(([id, _]) => id);

        if (completed.length === 0) {
            alert("没有已完成的待办事项！");
            return;
        }

        if (confirm(`确定要删除 ${completed.length} 个已完成的待办事项吗？`)) {
            completed.forEach(id => deleteItem(id));
        }
    };

    // 导出数据
    let exportData = function() {
        const data = Object.entries(itemsList)
            .filter(([_, item]) => item !== null)
            .map(([id, item]) => ({
                id: parseInt(id),
                text: item.text,
                completed: item.completed,
                priority: item.priority,
                deadline: item.deadline,
                tags: item.tags
            }));

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `todolist-backup-${new Date().toISOString().split("T")[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    // 导入数据
    let importData = function(file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const data = JSON.parse(e.target.result);
                if (!Array.isArray(data)) {
                    throw new Error("Invalid data format");
                }

                let imported = 0;
                data.forEach(item => {
                    const id = currentId;
                    addItem(item.text, id, false, {
                        priority: item.priority || "medium",
                        deadline: item.deadline || null,
                        tags: item.tags || [],
                        isCompleted: item.completed || false
                    });
                    imported++;
                });

                alert(`成功导入 ${imported} 个待办事项！`);
            } catch (err) {
                alert("导入失败：" + err.message);
            }
        };
        reader.readAsText(file);
    };

    // 初始化统计信息 DOM
    let initStats = function() {
        let itemsListDom = document.querySelector(".items-list");
        statsDom = document.createElement("div");
        statsDom.className = "stats-container";
        itemsListDom.insertBefore(statsDom, itemsListDom.firstChild);
        updateStats();
    };

    // 初始化过滤器
    let initFilters = function() {
        let filterContainer = document.createElement("div");
        filterContainer.className = "filter-bar";

        filterContainer.innerHTML = `
            <div class="filter-tabs">
                <button class="filter-tab ${currentFilter.type === "all" ? "active" : ""}" data-filter="all">全部</button>
                <button class="filter-tab ${currentFilter.type === "ongoing" ? "active" : ""}" data-filter="ongoing">进行中</button>
                <button class="filter-tab ${currentFilter.type === "completed" ? "active" : ""}" data-filter="completed">已完成</button>
            </div>
            <div class="tags-filter"></div>
            <div class="search-box">
                <input type="text" placeholder="搜索..." id="search-input">
            </div>
        `;

        let itemsListDom = document.querySelector(".items-list");
        itemsListDom.insertBefore(filterContainer, itemsListDom.children[1]);

        // 状态过滤器
        filterContainer.querySelectorAll(".filter-tab").forEach(tab => {
            tab.addEventListener("click", () => {
                currentFilter.type = tab.dataset.filter;
                filterContainer.querySelectorAll(".filter-tab").forEach(t => t.classList.remove("active"));
                tab.classList.add("active");
                filterItems();
            });
        });

        // 搜索
        const searchInput = filterContainer.querySelector("#search-input");
        let searchTimeout;
        searchInput.addEventListener("input", function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentFilter.keyword = this.value.trim();
                filterItems();
            }, 300);
        });

        renderTagFilters();
    };

    // 初始化操作按钮
    let initActions = function() {
        let actionsDiv = document.createElement("div");
        actionsDiv.className = "actions-bar";
        actionsDiv.innerHTML = `
            <button class="action-btn clear-completed" title="清除已完成">🗑 清除已完成</button>
            <button class="action-btn export-data" title="导出备份">📤 导出</button>
            <button class="action-btn import-data" title="导入备份">📥 导入</button>
            <button class="action-btn toggle-theme" title="切换主题">🌙 主题</button>
        `;

        let addItemDiv = document.querySelector(".add-item");
        addItemDiv.parentNode.insertBefore(actionsDiv, addItemDiv.nextSibling);

        actionsDiv.querySelector(".clear-completed").addEventListener("click", clearCompleted);
        actionsDiv.querySelector(".export-data").addEventListener("click", exportData);

        const importBtn = actionsDiv.querySelector(".import-data");
        importBtn.addEventListener("click", () => {
            let input = document.createElement("input");
            input.type = "file";
            input.accept = ".json";
            input.click();
            input.addEventListener("change", () => {
                if (input.files[0]) {
                    importData(input.files[0]);
                }
            });
        });

        const themeBtn = actionsDiv.querySelector(".toggle-theme");
        themeBtn.addEventListener("click", toggleTheme);
    };

    // 切换主题
    let toggleTheme = function() {
        document.body.classList.toggle("dark-mode");
        const isDark = document.body.classList.contains("dark-mode");
        localStorage.setItem("darkMode", isDark);
        themeBtn = themeBtn || document.querySelector(".toggle-theme");
        themeBtn.textContent = isDark ? "☀️ 主题" : "🌙 主题";
    };

    // 初始化深色模式
    let initTheme = function() {
        if (localStorage.getItem("darkMode") === "true") {
            document.body.classList.add("dark-mode");
        }
    };

    // 初始化：从 Local Storage 加载数据
    let init = function() {
        initTheme();
        initStats();
        initFilters();
        initActions();

        if (window.localStorage.getItem("count") !== null) {
            if (window.localStorage.length === 1) {
                window.localStorage.removeItem("count");
            } else {
                currentId = Number(window.localStorage.getItem("count")) + 1;
                for (let i = 0; i < currentId; i++) {
                    let content = window.localStorage.getItem(i.toString());
                    if (content) {
                        content = JSON.parse(content);
                        addItem(content.text, i, true, {
                            priority: content.priority || "medium",
                            deadline: content.deadline || null,
                            tags: content.tags || [],
                            isCompleted: content.completed || false
                        });
                    }
                }
            }
        }
        updateStats();
        updateTagsDisplay();
    };

    init();

    if (typeof typeQuote === "function") {
        setTimeout(typeQuote, 1000);
    }

    // 返回单例对象
    return {
        addItem,
        deleteItem,
        completeItem,
        editItem,
        setDeadline,
        addTag,
        cyclePriority,
        clearCompleted,
        exportData,
        importData,
        toggleTheme
    };
})();