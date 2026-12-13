# -*- coding: utf-8 -*-
"""绘制简易购物车 SVG 图标（手绘线条风，适配半透明玻璃底）"""
import math

W = H = 48
parts = []

def path(d, sw=2.6, color='#4a453c', cap='round', join='round', fill='none', extra=''):
    parts.append(f'<path d="{d}" stroke="{color}" stroke-width="{sw}" stroke-linecap="{cap}" stroke-linejoin="{join}" fill="{fill}" {extra}/>')

def circle(cx, cy, r, sw=2.6, color='#4a453c', fill='none'):
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" stroke="{color}" stroke-width="{sw}" fill="{fill}"/>')

# 车身：斜把手 + 梯形车斗
path('M4 8 L12 8 L17 30 L40 30 L44 14 L15 14')
# 车斗前沿小竖线（强调结构）
path('M20 14 L23 30', sw=1.6, color='#8a8375')
# 车斗高光弧线（衬线感细节）
path('M28 17.5 Q34 16.5 38 17.5', sw=1.4, color='#D97757')
# 两个轮子
circle(21, 40, 4.2)
circle(37, 40, 4.2)
# 轮毂点
circle(21, 40, 1.1, sw=1.6, fill='#4a453c')
circle(37, 40, 1.1, sw=1.6, fill='#4a453c')
# 车内一颗"墨滴"表示收藏的字词（朱砂点缀）
parts.append('<path d="M30 22 Q26.6 25.4 26.6 27.8 A3.4 3.4 0 0 0 33.4 27.8 Q33.4 25.4 30 22 Z" fill="#D97757" stroke="none"/>')

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
    + ''.join(parts) + '</svg>'
)

out = r"D:\DS Harness\workspace\workspace for z\高考必背60篇\site\src\cart-icon.svg"
with open(out, 'w', encoding='utf-8') as f:
    f.write(svg)
print('written', out, len(svg), 'chars')

# 同步生成预览PNG（Pillow不直接渲SVG，改为栅格化同样图形做肉眼校验）
from PIL import Image, ImageDraw
img = Image.new('RGBA', (W*8, H*8), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
s = 8
def lp(pts, color=(74,69,60,255), w=int(2.6*s)):
    d.line(pts, fill=color, width=w, joint='curve')
# 车身
lp([(4*s,8*s),(12*s,8*s),(17*s,30*s),(40*s,30*s),(44*s,14*s),(15*s,14*s)])
lp([(20*s,14*s),(23*s,30*s)], color=(138,131,117,255), w=int(1.6*s))
d.arc([28*s,15*s,38*s,20*s], 200, 340, fill=(217,119,87,255), width=int(1.4*s))
for cx in (21, 37):
    d.ellipse([(cx-4.2)*s,(40-4.2)*s,(cx+4.2)*s,(40+4.2)*s], outline=(74,69,60,255), width=int(2.6*s))
    d.ellipse([(cx-1.1)*s,(40-1.1)*s,(cx+1.1)*s,(40+1.1)*s], fill=(74,69,60,255))
d.polygon([(30*s,22*s),(26.6*s,25.4*s),(26.6*s,27.8*s),(30*s,29.6*s),(33.4*s,27.8*s),(33.4*s,25.4*s)], fill=(217,119,87,255))
img.save(r"D:\DS Harness\workspace\workspace for z\高考必背60篇\site\cart-icon-preview.png")
print('preview saved')
