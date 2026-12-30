"""会話記録から、作業ID の返答を取り出して <OUT>/out.md に保存する。まだなら終了コード 1。

使い方: python3 -I collect.py <codex|agy> <作業ID> <OUT>
"""
import glob
import json
import os
import sys

agent, work_id, out = sys.argv[1:4]
END = 'TASK_COMPLETE'
HOME = os.path.expanduser('~')
PATTERN = {
    'codex': f'{HOME}/.codex/sessions/*/*/*/*.jsonl',
    'agy': f'{HOME}/.gemini/antigravity-cli/brain/*/.system_generated/logs/transcript_full.jsonl',
}[agent]
started = os.path.getmtime(f'{out}/prompt.txt')

for path in glob.glob(PATTERN):
    if os.path.getmtime(path) < started:
        continue
    with open(path, encoding='utf8') as f:
        log = f.read()
    if f'作業ID: {work_id}' not in log and work_id not in log:
        continue
    for line in log.splitlines():
        try:
            record = json.loads(line)
        except json.JSONDecodeError:  # 書き込み途中の行
            continue
        if agent == 'codex':
            payload = record.get('payload') or {}
            text = payload.get('last_agent_message') if payload.get('type') == 'task_complete' else None
        else:
            done = record.get('type') == 'PLANNER_RESPONSE' and record.get('status') == 'DONE'
            text = record.get('content') if done else None
        lines = (text or '').strip().splitlines()
        if lines and lines[-1].strip(' *`') == END:
            with open(f'{out}/out.md', 'w', encoding='utf8') as f:
                f.write('\n'.join(lines[:-1]).strip() + '\n')
            sys.exit(0)
sys.exit(1)
