import { AmazonConnectNamespace } from "../amazon-connect-namespace";
import { ModuleProxy } from "./module-proxy";
import { Proxy } from "./proxy";

export function createModuleProxy(
  proxy: Proxy,
  namespace: AmazonConnectNamespace,
): ModuleProxy {
  return {
    request: (command, data) => proxy.request(namespace, command, data),
    subscribe: (topic, handler, options) =>
      proxy.subscribe({ ...topic, namespace }, handler, { options }),
    unsubscribe: (topic, handler) =>
      proxy.unsubscribe({ ...topic, namespace }, handler),
    getProxyInfo: () => ({
      connectionStatus: proxy.connectionStatus,
      proxyType: proxy.proxyType,
    }),
    onConnectionStatusChange: (h) => proxy.onConnectionStatusChange(h),
    offConnectionStatusChange: (h) => proxy.offConnectionStatusChange(h),
  };
}
