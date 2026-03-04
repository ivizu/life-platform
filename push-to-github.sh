#!/bin/bash

# GitHub 推送脚本
# 使用方法: ./push-to-github.sh <你的GitHub用户名> [仓库名]

set -e

USERNAME=$1
REPO_NAME=${2:-life-platform}

if [ -z "$USERNAME" ]; then
    echo "错误: 请提供 GitHub 用户名"
    echo "用法: ./push-to-github.sh <你的GitHub用户名> [仓库名]"
    exit 1
fi

echo "=========================================="
echo "准备推送到 GitHub"
echo "用户名: $USERNAME"
echo "仓库名: $REPO_NAME"
echo "=========================================="

# 检查是否已初始化 git
if [ ! -d ".git" ]; then
    echo "初始化 Git 仓库..."
    git init
fi

# 配置 git (如果未配置)
if ! git config user.name > /dev/null; then
    git config user.name "Developer"
fi
if ! git config user.email > /dev/null; then
    git config user.email "dev@example.com"
fi

# 添加所有文件
echo "添加文件到暂存区..."
git add -A

# 提交更改
if git diff --cached --quiet; then
    echo "没有需要提交的更改"
else
    echo "提交更改..."
    git commit -m "修复商家工作台undefined问题，添加管理员查看店铺详情，添加详细API日志"
fi

# 添加远程仓库
REMOTE_URL="https://github.com/$USERNAME/$REPO_NAME.git"
echo "远程仓库地址: $REMOTE_URL"

# 检查远程仓库是否已存在
if git remote get-url origin > /dev/null 2>&1; then
    echo "更新远程仓库地址..."
    git remote set-url origin "$REMOTE_URL"
else
    echo "添加远程仓库..."
    git remote add origin "$REMOTE_URL"
fi

# 推送到 GitHub
echo "=========================================="
echo "正在推送到 GitHub..."
echo "=========================================="

if git push -u origin master --force; then
    echo "=========================================="
    echo "推送成功!"
    echo "仓库地址: https://github.com/$USERNAME/$REPO_NAME"
    echo "=========================================="
else
    echo "=========================================="
    echo "推送失败，请检查:"
    echo "1. GitHub 用户名是否正确"
    echo "2. 仓库是否存在"
    echo "3. 是否有写入权限"
    echo "=========================================="
    exit 1
fi
