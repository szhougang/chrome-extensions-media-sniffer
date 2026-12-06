// 页面加载时，读取已保存的设置
document.addEventListener('DOMContentLoaded', () => {
    chrome.storage.local.get(['matchType', 'pattern', 'targetFolder'], (result) => {
        if (result.matchType) {
            // 根据保存的值选中对应的 Radio 按钮
            const radio = document.querySelector(`input[name="matchType"][value="${result.matchType}"]`);
            if (radio) {
                radio.checked = true;
            }
        }
        if (result.pattern) {
            document.getElementById('patternInput').value = result.pattern;
        }
        if (result.targetFolder) {
            document.getElementById('folderInput').value = result.targetFolder;
        }
        if (result.pattern) {
            document.getElementById('status').textContent = "✅ 已加载当前设置";
        }
    });
});

// 点击保存
document.getElementById('saveBtn').addEventListener('click', () => {
    // 获取当前选中的 Radio 的值
    const matchType = document.querySelector('input[name="matchType"]:checked').value;

    const pattern = document.getElementById('patternInput').value.trim();
    let folder = document.getElementById('folderInput').value.trim();

    if (!pattern) {
        document.getElementById('status').textContent = "❌ 请输入匹配规则";
        return;
    }

    if (matchType === 'regex') {
        try {
            new RegExp(pattern);
        } catch (e) {
            document.getElementById('status').textContent = "❌ 正则表达式不合法: " + e.message;
            return;
        }
    }

    if (!folder) {
        folder = "MediaSniffer";
        document.getElementById('folderInput').value = folder;
    }

    folder = folder.replace(/[\\/:*?"<>|]/g, "_");

    chrome.storage.local.set({
        matchType: matchType,
        pattern: pattern,
        targetFolder: folder
    }, () => {
        document.getElementById('status').textContent = "✅ 已保存，后台开始拦截";
        chrome.runtime.sendMessage({
            action: "updateSettings",
            matchType: matchType,
            pattern: pattern,
            folder: folder
        });
    });
});