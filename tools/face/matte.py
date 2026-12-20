import sys, glob, numpy as np, cv2, onnxruntime as ort
from PIL import Image
sess = ort.InferenceSession('/root/.u2net/isnet-general-use.onnx', providers=['CPUExecutionProvider'])
inp = sess.get_inputs()[0].name
def coarse(rgb):
    x = cv2.resize(rgb, (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 - 0.5
    o = sess.run(None, {inp: x.transpose(2, 0, 1)[None]})[0][0, 0]
    o = (o - o.min()) / (o.max() - o.min() + 1e-6)
    return cv2.resize(o, (rgb.shape[1], rgb.shape[0]))
def matte(rgb):
    h, w, _ = rgb.shape
    f = rgb.astype(np.float32)
    # flat grey background colour from the borders
    border = np.concatenate([f[:20].reshape(-1, 3), f[-20:].reshape(-1, 3), f[:, :20].reshape(-1, 3), f[:, -20:].reshape(-1, 3)])
    bg = np.median(border, 0)
    c = coarse(rgb)
    hard = (c > .5).astype(np.uint8)
    # keep the main blob only
    n, lab, st, _ = cv2.connectedComponentsWithStats(hard)
    if n > 1:
        k = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); hard = (lab == k).astype(np.uint8)
    hard = cv2.morphologyEx(hard, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    # fill holes
    ff = hard.copy(); m = np.zeros((h + 2, w + 2), np.uint8); cv2.floodFill(ff, m, (0, 0), 1); hard = hard | (1 - ff)
    inner = cv2.erode(hard, np.ones((15, 15), np.uint8))
    outer = cv2.dilate(hard, np.ones((25, 25), np.uint8))
    band = (outer > 0) & (inner == 0)
    # local foreground colour: blur of the solid inside, spread outward
    fg = f * inner[..., None]
    wsum = cv2.GaussianBlur(inner.astype(np.float32), (0, 0), 9)
    fgl = cv2.GaussianBlur(fg, (0, 0), 9) / np.maximum(wsum[..., None], 1e-3)
    # alpha = projection of (pixel - bg) on (fg - bg)
    d = fgl - bg; p = f - bg
    a = (p * d).sum(2) / np.maximum((d * d).sum(2), 25)
    a = np.clip(a, 0, 1)
    alpha = np.where(inner > 0, 1.0, np.where(band, a, 0.0)).astype(np.float32)
    # the network's soft mask caps the colour matte so grey-ish skin highlights at the edge are kept by it, not lost
    alpha = np.where(band, np.maximum(alpha * (c > .08), np.clip((c - .5) * 2.2, 0, 1) * (alpha > .15)), alpha)
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    alpha[alpha < .02] = 0
    # un-mix the grey background from the edge colours
    A = np.maximum(alpha[..., None], 1e-3)
    col = np.clip((f - (1 - A) * bg) / A, 0, 255)
    col = np.where(alpha[..., None] > .98, f, col)
    return np.dstack([col, alpha * 255]).astype(np.uint8)
if __name__ == '__main__':
    for fn in sys.argv[1:]:
        rgb = np.asarray(Image.open(fn).convert('RGB'))
        Image.fromarray(matte(rgb)).save(fn.rsplit('.', 1)[0] + '.png'); print('ok', fn, flush=True)
