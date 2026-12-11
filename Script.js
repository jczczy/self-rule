// ============================================================
// Clash Verge Rev 共存版增强版 —— 通用版（上传 GitHub 改名 Script.js，现用/网吧共用）
// 配对覆写：Merge.yaml / Merge-2026-12-09-ForCyberCafe.yaml（健康检查 url 已在 Merge 内补齐）
// 分工：覆写保留全部代码；脚本不接管 proxy-groups /
//       rule-providers / rules，只做下面四件事：
//       1. 过滤信息节点（手写/payload/provider exclude-filter/组引用）
//       2. 过滤日志 + 白名单 keepPattern（默认留空）
//       3. 去重（组引用、规则的完全重复项只留第一条）
//       4. 配置自检警告（只警告不改动，写脚本控制台日志）
// 三个脚本逻辑完全一致，仅文件头标注不同。
// 本地落地文件名：profiles\Script.js
// ============================================================

function main(config, profileName) {
  // ===== 可调参数 =====
  // 白名单：名字命中此正则的节点永不删除（留空 = 不启用）。
  // 例：keepPattern = "官网专线|客服节点"。
  // 注意：白名单对手写节点、inline payload、策略组引用有效；
  // provider 节点靠 exclude-filter 过滤，mihomo 的 RE2 正则不支持
  // “排除关键词但放行某节点”的写法，白名单对 provider 节点无效。
  var keepPattern = "";
  var keepRegex = keepPattern ? new RegExp(keepPattern, "i") : null;

  var rejectPattern =
    "流量|官网|过期|到期|剩余|套餐|重置|联系|公告|通知|续费|客服|教程|优惠|工单|" +
    "expire|expiry|remaining|traffic|official|website|announcement";
  var rejectRegex = new RegExp(rejectPattern, "i");
  var removed = {};
  var removedNames = [];
  var groupNames = {};

  if (Array.isArray(config["proxy-groups"])) {
    config["proxy-groups"].forEach(function (group) {
      if (group && typeof group.name === "string") {
        groupNames[group.name] = true;
      }
    });
  }

  function isInfoNode(name) {
    if (!name || !rejectRegex.test(name)) return false;
    if (keepRegex && keepRegex.test(name)) return false;
    return true;
  }

  function filterNodes(nodes) {
    return nodes.filter(function (proxy) {
      var name = proxy && typeof proxy.name === "string" ? proxy.name : "";
      if (isInfoNode(name)) {
        removed[name] = true;
        removedNames.push(name);
        return false;
      }
      return true;
    });
  }

  // 1. 过滤手写节点
  if (Array.isArray(config.proxies)) {
    config.proxies = filterNodes(config.proxies);
  }

  // 2. 给每个 proxy-provider 加排除过滤；已有 exclude-filter 用单个反引号追加，
  //    这是 mihomo 分隔多条正则的写法（源码 strings.Split(excludeFilter, "`")），
  //    不要改成三个反引号
  var providerCount = 0;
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
        providerCount++;
      } else if (old.indexOf(rejectPattern) === -1) {
        provider["exclude-filter"] = old + "`(?i)" + rejectPattern;
        providerCount++;
      }
    });
  }

  // 3. 清掉策略组里指向已删节点、或名字命中关键词的显式引用
  //    组名和 DIRECT/REJECT 等内置项优先保留，不删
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
        return !isInfoNode(name);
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

  // 4. 日志：在 Verge 界面可查看，确认过滤了什么、有没有误杀
  console.log(
    "[信息节点过滤] 订阅: " + (profileName || "(未知)") +
    " | 删除手写/payload 节点 " + removedNames.length + " 个" +
    (removedNames.length ? ": " + removedNames.join(", ") : "") +
    " | 给 " + providerCount + " 个 provider 追加了 exclude-filter"
  );
  if (keepRegex) {
    console.log("[信息节点过滤] 白名单已启用: " + keepPattern + "（对 provider 节点无效）");
  }

  // 5. 去重：策略组显式引用、规则列表里的完全重复项只留第一条
  var deduped = 0;
  if (Array.isArray(config["proxy-groups"])) {
    config["proxy-groups"].forEach(function (group) {
      if (!group || !Array.isArray(group.proxies)) return;
      var seen = {};
      group.proxies = group.proxies.filter(function (name) {
        if (seen[name]) { deduped++; return false; }
        seen[name] = true;
        return true;
      });
    });
  }
  if (Array.isArray(config.rules)) {
    var seenRules = {};
    config.rules = config.rules.filter(function (rule) {
      if (seenRules[rule]) { deduped++; return false; }
      seenRules[rule] = true;
      return true;
    });
  }

  // 6. 配置自检（只警告不改动）：规则指向不存在的组、
  //    RULE-SET 引用不存在的 provider、组 use 不存在的 provider、组重名
  var warnings = [];
  var groupCount = {};
  if (Array.isArray(config["proxy-groups"])) {
    config["proxy-groups"].forEach(function (group) {
      if (group && typeof group.name === "string") {
        groupCount[group.name] = (groupCount[group.name] || 0) + 1;
      }
    });
    Object.keys(groupCount).forEach(function (name) {
      if (groupCount[name] > 1) warnings.push("策略组重名: " + name);
    });
    config["proxy-groups"].forEach(function (group) {
      if (!group || !Array.isArray(group.use)) return;
      group.use.forEach(function (providerName) {
        if (!providers || !providers[providerName]) {
          warnings.push("组 " + group.name + " use 了不存在的 provider: " + providerName);
        }
      });
    });
  }
  if (Array.isArray(config.rules)) {
    var ruleProviders = config["rule-providers"] || {};
    config.rules.forEach(function (rule) {
      if (typeof rule !== "string") return;
      var parts = rule.split(",");
      if (parts[0] === "RULE-SET" && !ruleProviders[parts[1]]) {
        warnings.push("RULE-SET 引用不存在的 provider: " + parts[1]);
      }
      var target = parts[parts.length - 1];
      if (target === "no-resolve") target = parts[parts.length - 2];
      if (target && !groupNames[target] && !builtins[target]) {
        // 目标也可能是节点名，只记录不拦截
        warnings.push("规则目标不是策略组/内置项（可能是节点名）: " + rule);
      }
    });
  }
  console.log(
    "[配置增强] 去重 " + deduped + " 项" +
    " | 自检警告 " + warnings.length + " 条" +
    (warnings.length ? ": " + warnings.join("; ") : "")
  );

  return config;
}
