// ============================================================
// Clash Verge Rev 共存版 —— 网吧版 —— 脚本部分
// 配对覆写：Merge-Coexist-CyberCafe-20261211-1108.yaml（来源 Merge-2026-12-09-ForCyberCafe.yaml）
// 分工：脚本只过滤信息节点（手写节点、provider exclude-filter、
//       inline payload、策略组引用），不接管 proxy-groups /
//       rule-providers / rules，那些全在配对覆写里。
//       现用版与网吧版脚本逻辑完全一致，仅文件头标注不同。
// 用法：本文件内容放进「全局扩展脚本」，配对覆写内容放进
//       「全局扩展覆写配置」。本地文件名仍是 profiles\Script.js
//       和 profiles\Merge.yaml。
// ============================================================

function main(config, profileName) {
  var rejectPattern =
    "流量|官网|过期|到期|剩余|套餐|重置|联系|公告|通知|续费|客服|教程|优惠|工单|" +
    "expire|expiry|remaining|traffic|official|website|announcement";
  var rejectRegex = new RegExp(rejectPattern, "i");
  var removed = {};
  var groupNames = {};

  if (Array.isArray(config["proxy-groups"])) {
    config["proxy-groups"].forEach(function (group) {
      if (group && typeof group.name === "string") {
        groupNames[group.name] = true;
      }
    });
  }

  function filterNodes(nodes) {
    return nodes.filter(function (proxy) {
      var name = proxy && typeof proxy.name === "string" ? proxy.name : "";
      if (name && rejectRegex.test(name)) {
        removed[name] = true;
        return false;
      }
      return true;
    });
  }

  // 1. 过滤手写节点
  if (Array.isArray(config.proxies)) {
    config.proxies = filterNodes(config.proxies);
  }

  // 2. 给每个 proxy-provider 加排除过滤；已有 exclude-filter 用反引号追加，
  //    这是 mihomo 分隔多条正则的写法，不破坏原有规则
  var providers = config["proxy-providers"];
  if (providers && typeof providers === "object") {
    Object.keys(providers).forEach(function (key) {
      var provider = providers[key];
      if (!provider || typeof provider !== "object") return;

      // inline provider 的节点写在 payload 里，一并过滤
      if (Array.isArray(provider.payload)) {
        provider.payload = filterNodes(provider.payload);
      }

      var old =
        typeof provider["exclude-filter"] === "string"
          ? provider["exclude-filter"].trim()
          : "";
      if (!old) {
        provider["exclude-filter"] = "(?i)" + rejectPattern;
      } else if (old.indexOf(rejectPattern) === -1) {
        provider["exclude-filter"] = old + "`(?i)" + rejectPattern;
      }
    });
  }

  // 3. 清掉策略组里指向已删节点、或名字命中关键词的显式引用
  //    组名和 DIRECT/REJECT 等内置项不删
  var builtins = {
    DIRECT: true,
    REJECT: true,
    "REJECT-DROP": true,
    PASS: true,
    COMPATIBLE: true,
    GLOBAL: true
  };
  if (Array.isArray(config["proxy-groups"])) {
    config["proxy-groups"].forEach(function (group) {
      if (!group || !Array.isArray(group.proxies)) return;
      group.proxies = group.proxies.filter(function (name) {
        if (typeof name !== "string") return true;
        if (groupNames[name] || builtins[name]) return true;
        if (removed[name]) return false;
        return !rejectRegex.test(name);
      });
      // 组被删空且没有其他节点来源时，用 DIRECT 兜底，防止配置加载失败
      if (
        group.proxies.length === 0 &&
        !group.use &&
        !group["include-all"] &&
        !group["include-all-proxies"] &&
        !group["include-all-providers"]
      ) {
        group.proxies = ["DIRECT"];
      }
    });
  }

  return config;
}
