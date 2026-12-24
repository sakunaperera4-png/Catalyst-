# Catalyst OS

Catalyst OS is a lightweight Debian 13 (Trixie) live/installer ISO that starts
Chromium in kiosk mode at the configured website. It uses Openbox rather than a
full desktop environment and enables zram to make 2 GB RAM PCs more usable.
On startup it opens only `https://catalystos.ai.studio` in Chromium. An
auto-hidden translucent controls dock provides Wi-Fi, Bluetooth, split-view,
URL, and power controls.

## Build the ISO

Build on a Debian 13 amd64 machine with internet access. Install the build tools
and run the script as root:

```sh
sudo apt update
sudo apt install live-build debootstrap xorriso squashfs-tools \
  dosfstools mtools grub-pc-bin grub-efi-amd64-bin
sudo ./scripts/build-iso.sh
```

The result is `live-image-amd64.hybrid.iso`. The build uses Debian's Trixie
repositories.
The default site is `https://catalystos.ai.studio`. On the running system,
press **Super+U** or open **Website URL** from the dock to enter and save a path
on that site; it takes effect immediately and is reused at the next boot. Move
the pointer to the bottom edge to reveal the dock. **Super+S** opens the site
side by side in Chromium, **Super+F** toggles full screen, and **Super+P**
opens the shutdown/restart menu.

## Dual boot with Windows

The installed system hides the boot menu and starts Catalyst directly. Use the
PC's firmware boot menu to select Windows, or hold **Esc** while starting to
show GRUB. The ISO includes Debian Installer with live-system installation support, so
installing from it puts Catalyst OS on the disk. Internet access is recommended
for firmware and updates. It does not resize or repartition a Windows disk
automatically. Back up important files first. In Windows, disable Fast Startup,
save the BitLocker recovery key if BitLocker is enabled, and use Disk Management
to shrink the Windows partition. Leave at least 25 GB as **unallocated space**.
Do not format or delete the Windows or EFI System partitions.

Boot the ISO in the same UEFI/legacy mode as Windows, choose the installer, and
install Catalyst OS only into the unallocated space. For manual partitioning,
reuse the existing EFI System Partition without formatting it, and create
Linux partitions only in the unallocated space. The installer should add
Windows to the boot menu; if it does not, Windows Boot Manager should remain
available through the PC's UEFI boot menu. Verify both operating systems
before relying on the machine.

## Hardware notes

The image is configured for x86_64 PCs and a lean kiosk session. 2 GB RAM is a
practical minimum, not a guarantee that every modern website will run smoothly;
the site's own memory use is outside the OS's control. Wi-Fi depends on the
device's supported kernel driver and firmware. The image includes common Intel,
Realtek, Atheros, and Broadcom firmware, plus NetworkManager and Bluetooth
management tools. Wi-Fi and Bluetooth are managed from the OS tray; a web page
cannot change system Wi-Fi settings. The site can use Bluetooth only if it
implements the browser Web Bluetooth API and the user grants permission.
The existing CatalystOS website provides the Apple-logo boot intro; the kiosk
opens that site directly rather than substituting a separate splash. Its DNS
could not be resolved from the build environment, so confirm the site is
reachable before first boot.
