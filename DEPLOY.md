# 部署与数据边界

## GitHub Pages

在仓库根目录执行 npm ci、npm run check 和 npm test。将 VITE_GAME_ORIGIN 指向自己的 HTTPS API 源，不能包含路径、尾斜杠或密钥。所有 VITE_ 变量都会进入客户端。生成命令会重建 docs，仅在这里放构建产物。

~~~sh
VITE_GAME_ORIGIN=https://api.example.org npm run pages
~~~

提交 docs，在 Settings → Pages 选择 main 和 /docs。内置相对路径适配项目子目录。发布前检查构建产物中 API 指向自己的服务。仓库内现成的 docs 连接本项目的线上服务，开发请使用 npm start。

## 游戏与投稿服务

1. 使用 Node.js 24.16+，在 Linux 上用专用低权限用户运行。以 campuses/fzu 为工作目录，执行 node game/serve.mjs。PUBLIC_HOST 填 API 主机名，PAGES_ORIGIN 填前端源（例如 https://example.github.io，不带路径或尾斜杠）。该源下的所有项目共享信任边界，勿在同源部署不受信任的内容。
2. HTTPS 入口使用 80 和 443，需要绑定低端口的权限。通过服务管理器将私钥和完整证书链作为 key、cert 文件挂载到 CREDENTIALS_DIRECTORY。静态备用站使用 /opt/qishan/current/dist，证书验证目录为 /opt/qishan/certroot。不要将证书或密钥提交到 Git。
3. 为服务账户单独创建 /var/lib/qishan。首次启动会自动初始化 players.sqlite。备份 SQLite 时使用一致性快照。跨站会话使用 Secure、HttpOnly、Partitioned Cookie，禁用跨站存储的浏览器可能需要切换至系统浏览器。原站和 Pages 需分别登录。
4. 投稿服务单独运行。在 panorama 中创建 Python 虚拟环境，安装 requirements-inbox.txt 和系统 ffmpeg、ffprobe。将 CAMPUS_SOCKET 设为 /run/qishan-inbox/post.sock，CAMPUS_INBOX 设为独立的私有可写目录，运行 python campus_server.py。通过独立用户及共享套接字组限制访问。不要从 Web 根目录提供数据库、原始投稿或备份。
5. 检查 /api/game/online、登录与退出、邀请链接、投稿限流。不要把真实账号、会话 Cookie 或投稿内容写入调试日志。

## 模型与素材

Blender 4.5 的 core_architecture.py 和 jinjiang.py 生成教学区主体和晋江楼。以 campuses/fzu/models 为工作目录分别使用 blender -b -P ../panorama/脚本名 执行。将 core.glb 以 gzip 压缩为 ../panorama/public/core.bin，晋江楼脚本自行输出对应文件。运行前备份本地美术修改。

公开版以原创山水标识、程序化石刻和合成提示音替代未分发资源。Pages 演示版从 API 主机读取 fzu-seal.png、gate-stone.jpg、gym-interior-360.jpg 和 view-*.webp。自部署请将已授权的资源放在服务器 dist 目录并调整 Visits.tsx 的视角表。请先核实授权及隐私。发布地图数据需保留 OpenStreetMap 署名和适用的 ODbL 条款。

## 贡献前

请检查 git diff --cached 和素材授权。只提交源码和必要的公开资源。发现安全问题请使用维护者提供的私密渠道，避免公开真实用户资料或可复用凭据。

