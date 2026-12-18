# Cartes de profondeur (Depth Anything V2) + masques sujet (ISNet) pour les photos.
import sys, os, numpy as np, onnxruntime as ort
from PIL import Image, ImageFilter
M = sys.argv[1]; src = sys.argv[2]; out = sys.argv[3]; os.makedirs(out, exist_ok=True)
so = ort.SessionOptions(); so.intra_op_num_threads = 4
dep = ort.InferenceSession(f'{M}/depth_base.onnx', so, providers=['CPUExecutionProvider'])
isn = ort.InferenceSession(f'{M}/isnet.onnx', so, providers=['CPUExecutionProvider'])
mean = np.array([0.485, 0.456, 0.406]); std = np.array([0.229, 0.224, 0.225])
for f in sys.argv[4:]:
    im = Image.open(os.path.join(src, f)).convert('RGB'); W, H = im.size
    # profondeur : côté court 518, multiples de 14
    s = 518 / min(W, H); w = int(round(W * s / 14)) * 14; h = int(round(H * s / 14)) * 14
    x = (np.asarray(im.resize((w, h), Image.BICUBIC)) / 255.0 - mean) / std
    d = dep.run(None, {dep.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
    d = (d - d.min()) / (d.max() - d.min() + 1e-6)
    Image.fromarray((d * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(2)).save(os.path.join(out, f.rsplit('.', 1)[0] + '_depth.png'))
    # masque sujet
    x = np.asarray(im.resize((1024, 1024), Image.BICUBIC)) / 255.0 - 0.5
    m = isn.run(None, {isn.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0][0]
    m = (m - m.min()) / (m.max() - m.min() + 1e-6)
    Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).save(os.path.join(out, f.rsplit('.', 1)[0] + '_matte.png'))
    print('ok', f, (w, h))
