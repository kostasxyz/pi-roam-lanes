# Lanes

A [Pi Roam](https://pi.dev/roam) sidebar that groups sessions by project. Projects with open questions or failures rise to the top, so you can see which agent needs you and why.

![Lanes in light and dark mode: an agent asks about missing emails, and the folded project still shows “1 needs you”.](docs/lanes.png)

## Install

Requires Pi Roam 1.10 or later in the 1.x series with `pi.coding` enabled. **Turn off any other sidebar replacement first**, including Threads.

With Pi Roam running:

```sh
pi-roam plugin install git:github.com/kostasxyz/pi-roam-lanes
```

Or paste `https://github.com/kostasxyz/pi-roam-lanes.git` into **Plugins → Add plugin**.

Disable **Lanes** in Plugins to restore the default sidebar.

## Using Lanes

- **Click a project’s initial** to fold it. You’ll still see whether anyone needs you.
- **Open a session’s menu** to pin it, label it, or choose **Make lead** to put it in the project header.
- **Snooze** a session until later. A new question or failure brings it back early.
- **Settle** a finished session to hide it until activity resumes.

These choices follow you across devices, except for folds, which stay on the device where you set them.

**GitHub pull requests:** Lanes detects PR links in your messages and in supported `gh pr` commands run by agents. It uses the [GitHub CLI](https://cli.github.com/) on the session’s machine to fetch titles and status. Other people in the session can see those details.

[Sidebar guide and development notes](docs/guide.md) · [MIT license](LICENSE)

Based on [Threads](https://github.com/dbachelder/pi-roam-threads) by Dan Bachelder, including its snooze, settle, and pull request features.
