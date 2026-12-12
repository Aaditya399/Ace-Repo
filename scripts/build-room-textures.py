"""Builds the room textures from the reference photo.
Outputs public/room/{photo.jpg, background.jpg, cutouts.png}.
Run: python3 scripts/build-room-textures.py <photo>
Polygons are traced on 4x crops: (crop origin, points)."""
import sys
import cv2
import numpy as np

SHAPES = {
    # channel order in cutouts.png: R = lamp, G = mug + astronaut + pens, B = telescope
    'lamp': ((260, 280), [
        [(550,75),(490,70),(400,90),(320,140),(240,210),(180,300),(145,380),(143,460),(160,540),(200,620),(255,690),
         (300,715),(262,710),(268,780),(288,925),(335,950),(520,800),(720,910),(758,880),(722,695),(680,705),(760,620),
         (810,540),(842,470),(805,472),(720,530),(640,555),(560,545),(490,500),(430,430),(400,350),(397,290),(415,225),(460,160),(510,115),(556,88)]]),
    'mug': ((505, 395), [
        [(75,90),(100,72),(180,62),(300,60),(390,68),(428,88),(432,130),(500,125),(545,160),(565,215),(550,285),(500,340),
         (425,385),(400,435),(350,465),(260,478),(170,468),(130,445),(95,390),(83,280)]]),
    'astro': ((820, 330), [
        [(190,50),(230,55),(265,80),(282,120),(278,150),(262,190),(300,215),(325,260),(330,310),(322,360),(285,358),(282,320),
         (262,300),(268,370),(285,420),(278,470),(292,490),(290,512),(215,515),(208,480),(195,420),(180,480),(172,515),(98,510),
         (95,480),(112,455),(108,380),(122,320),(122,300),(105,320),(100,360),(66,355),(62,310),(75,260),(100,200),(125,185),
         (115,130),(120,95),(145,68)]]),
    'pens': ((900, 340), [
        [(72,175),(120,165),(200,160),(282,175),(278,425),(240,440),(150,442),(90,432),(72,410)],
        [(60,50),(80,45),(122,170),(92,175)],
        [(115,45),(135,45),(162,170),(135,170)],
        [(243,60),(262,65),(228,180),(200,175)],
        [(288,45),(310,50),(265,180),(238,178)]]),
    'scope': ((670, 260), [
        [(120,100),(150,60),(175,62),(300,140),(350,185),(370,150),(455,195),(450,212),(400,190),(380,200),(460,265),
         (500,238),(525,250),(490,300),(465,305),(400,270),(330,240),(300,260),(290,285),(385,305),(382,325),(320,300),
         (325,345),(300,345),(250,340),(255,300),(255,270),(280,215),(180,150),(130,125)],
        [(232,320),(262,325),(95,740),(70,735)],
        [(305,345),(330,340),(455,700),(430,710)],
        [(270,335),(295,335),(300,720),(280,720)],
        [(150,525),(270,505),(290,490),(300,510),(395,525),(395,540),(285,535),(160,545)]]),
}
CHANNEL = {'lamp': 2, 'mug': 1, 'astro': 1, 'pens': 1, 'scope': 0}  # OpenCV is BGR

photo = cv2.imread(sys.argv[1])
h, w = photo.shape[:2]
assert (w, h) == (1344, 756), 'polygons are traced for a 1344x756 photo'
cutouts = np.zeros((h, w, 3), np.uint8)
union = np.zeros((h, w), np.uint8)
for name, ((ox, oy), polys) in SHAPES.items():
    big = np.zeros((h * 4, w * 4), np.uint8)
    for p in polys:
        cv2.fillPoly(big, [np.array([(x + ox * 4, y + oy * 4) for x, y in p], np.int32)], 255)
    m = cv2.resize(big, (w, h), interpolation=cv2.INTER_AREA)
    # grow slightly so soft edges are not left behind (more for the glowing lamp)
    m = cv2.dilate(m, np.ones((7, 7) if name == 'lamp' else (3, 3), np.uint8))
    cutouts[:, :, CHANNEL[name]] = np.maximum(cutouts[:, :, CHANNEL[name]], m)
    union = np.maximum(union, m)

# Background = photo with the upright objects painted out, so moving the camera
# reveals wall/desk behind them instead of a second copy.
hole = cv2.dilate((union > 20).astype(np.uint8) * 255, np.ones((9, 9), np.uint8))
background = cv2.inpaint(photo, hole, 7, cv2.INPAINT_TELEA)
cv2.imwrite('public/room/photo.jpg', photo, [cv2.IMWRITE_JPEG_QUALITY, 95])
cv2.imwrite('public/room/background.jpg', background, [cv2.IMWRITE_JPEG_QUALITY, 92])
cv2.imwrite('public/room/cutouts.png', cutouts)
if len(sys.argv) > 2:
    over = photo.copy()
    over[union > 128] = (over[union > 128] * 0.4 + np.array([0, 255, 0]) * 0.6).astype(np.uint8)
    cv2.imwrite(sys.argv[2] + '/overlay.png', over[200:560, 220:1040].repeat(2, 0).repeat(2, 1))
    cv2.imwrite(sys.argv[2] + '/background.png', background)
