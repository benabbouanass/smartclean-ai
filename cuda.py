import torch

print("✔ PyTorch version :", torch.__version__)
print("✔ CUDA disponible :", torch.cuda.is_available())

if torch.cuda.is_available():
    print("✔ Nom du GPU :", torch.cuda.get_device_name(0))
    print("✔ Version CUDA utilisée par PyTorch :", torch.version.cuda)
else:
    print("❌ Le GPU n'est pas détecté par PyTorch.")
