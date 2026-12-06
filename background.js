let currentSettings = {
    matchType: 'prefix',
    pattern: '',
    folder: 'MediaSniffer',
    regex: null // 缓存编译好的正则
};

// 启动时读取设置
chrome.storage.local.get(['matchType', 'pattern', 'targetFolder'], (result) => {
    if (result.pattern) {
        currentSettings.matchType = result.matchType || 'prefix';
        currentSettings.pattern = result.pattern;
        currentSettings.folder = result.targetFolder || 'MediaSniffer';

        if (currentSettings.matchType === 'regex') {
            currentSettings.regex = new RegExp(currentSettings.pattern);
        }

        console.log("已加载设置: ", currentSettings);
    }
});

// 监听来自 popup.js 的消息
chrome.runtime.onMessage.addListener((message) => {
    if (message.action === "updateSettings") {
        currentSettings.matchType = message.matchType;
        currentSettings.pattern = message.pattern;
        currentSettings.folder = message.folder;

        if (currentSettings.matchType === 'regex') {
            try {
                currentSettings.regex = new RegExp(currentSettings.pattern);
            } catch (e) {
                console.error("正则编译失败: ", e);
                currentSettings.regex = null;
            }
        } else {
            currentSettings.regex = null;
        }

        console.log("设置已更新: ", currentSettings);
    }
});

// 判断 URL 是否匹配
function isMatch(url) {
    const { matchType, pattern, regex } = currentSettings;

    if (!pattern) {
        return false;
    }

    const lowerUrl = url.toLowerCase();
    const lowerPattern = pattern.toLowerCase();

    switch (matchType) {
        case 'prefix':
            return lowerUrl.startsWith(lowerPattern);

        case 'contain':
            return lowerUrl.includes(lowerPattern);

        case 'suffix':
            return lowerUrl.endsWith(lowerPattern);

        case 'regex':
            if (!regex) {
                return false;
            }
            return regex.test(url);

        default:
            return false;
    }
}

// 监听请求
chrome.webRequest.onBeforeRequest.addListener(
    function(details) {
        if (!currentSettings.pattern) {
            return; // 没设置规则不拦截
        }

        if (isMatch(details.url)) {
            console.log("✅ 拦截到目标文件: ", details.url);

            // 提取文件名
            let filename = details.url.split('/').pop().split('?')[0];
            if (!filename || filename.length > 80 || /[\\/:*?"<>|]/.test(filename)) {
                filename = "file_" + Date.now() + ".bin";
            }

            const savePath = currentSettings.folder + "/" + filename;

            chrome.downloads.download({
                url: details.url,
                filename: savePath,
                conflictAction: "uniquify"
            }, (downloadId) => {
                if (chrome.runtime.lastError) {
                    console.error("❌ 下载失败: ", chrome.runtime.lastError.message);
                } else {
                    console.log("⬇️ 开始下载: ", savePath);
                }
            });
        }
    }, {
        urls: ["<all_urls>"]
    }, []
);