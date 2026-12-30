include $(TOPDIR)/rules.mk

PKG_NAME:=lucky
PKG_VERSION:=3.5.0
PKG_RELEASE:=1

PKG_LICENSE:=MIT
PKG_LICENSE_FILES:=LICENSE
PKG_MAINTAINER:=mxf172

# 预编译版本，必须用 GOARM=5（armv5 软浮点）：本目标的内核关闭了 VFP，
# 官方 armv7 发行包一启动就执行 VFP 指令，会以 SIGILL 反复崩溃。

include $(INCLUDE_DIR)/package.mk

# 纯预编译包，没有源码需要编译，覆盖默认的 Build/Compile，
# 否则会在空的 PKG_BUILD_DIR 里执行 make 而报 "No targets specified and no makefile found"。
define Build/Compile
endef

define Package/lucky
  SECTION:=net
  CATEGORY:=Network
  TITLE:=Lucky - reverse proxy, port forward and DDNS tool
  URL:=https://github.com/gdy666/lucky
  DEPENDS:=+luci-lua-runtime +luci-compat
endef

define Package/lucky/description
 Prebuilt Lucky $(PKG_VERSION) armv5 (soft float) build, the procd init
 script, the default UCI configuration and the bundled Lua LuCI interface
 (controller, views and zh-cn translation).
endef

define Package/lucky/conffiles
/etc/config/lucky
endef

define Package/lucky/install
	$(INSTALL_DIR) $(1)/usr/bin
	$(INSTALL_BIN) ./files/lucky $(1)/usr/bin/lucky
	$(INSTALL_DIR) $(1)/etc/init.d
	$(INSTALL_BIN) ./files/lucky.init $(1)/etc/init.d/lucky
	$(INSTALL_DIR) $(1)/etc/config
	$(INSTALL_CONF) ./files/lucky.config $(1)/etc/config/lucky
	$(INSTALL_DIR) $(1)/usr/lib/lua/luci
	$(CP) ./files/root/. $(1)/
endef

$(eval $(call BuildPackage,lucky))
