"""
PyTorch LSTM Model for Time-Series AQI Prediction
Constructs a multi-layer stacked LSTM network for sequential air quality forecasting.
Converts sequential temporal windows (e.g. past T timesteps) into AQI forecasts.
"""

import os
import numpy as np
import logging

logger = logging.getLogger(__name__)

try:
    import torch
    import torch.nn as nn
    from torch.utils.data import Dataset, DataLoader
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False
    logger.warning("PyTorch not yet imported or unavailable.")

if TORCH_AVAILABLE:
    class TimeSeriesDataset(Dataset):
        def __init__(self, X, y):
            self.X = torch.tensor(X, dtype=torch.float32)
            self.y = torch.tensor(y, dtype=torch.float32)

        def __len__(self):
            return len(self.X)

        def __getitem__(self, idx):
            return self.X[idx], self.y[idx]

    class AQILSTMNet(nn.Module):
        def __init__(self, input_size: int, hidden_size: int = 64, num_layers: int = 2, dropout: float = 0.2):
            super().__init__()
            self.lstm = nn.LSTM(
                input_size=input_size,
                hidden_size=hidden_size,
                num_layers=num_layers,
                batch_first=True,
                dropout=dropout if num_layers > 1 else 0.0
            )
            self.fc = nn.Sequential(
                nn.Linear(hidden_size, 32),
                nn.ReLU(),
                nn.Linear(32, 1)
            )

        def forward(self, x):
            # x shape: (batch_size, seq_len, input_size) or (batch_size, input_size)
            if x.dim() == 2:
                x = x.unsqueeze(1)
            out, _ = self.lstm(x)
            # Take final time-step representation
            last_step = out[:, -1, :]
            pred = self.fc(last_step)
            return pred

    class AQILSTMModel:
        def __init__(self, input_size: int = 15, hidden_size: int = 64, num_layers: int = 2, lr: float = 0.003):
            self.model_name = "PyTorch_LSTM_AQI_Forecaster"
            self.version = "aqi_lstm_v1.0"
            self.input_size = input_size
            self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
            self.net = AQILSTMNet(input_size=input_size, hidden_size=hidden_size, num_layers=num_layers).to(self.device)
            self.optimizer = torch.optim.Adam(self.net.parameters(), lr=lr)
            self.criterion = nn.MSELoss()
            self.features = []

        def fit(self, X_train, y_train, epochs=20, batch_size=64):
            self.features = list(X_train.columns) if hasattr(X_train, "columns") else []
            self.input_size = len(self.features)
            
            X_arr = X_train.values if hasattr(X_train, "values") else np.array(X_train)
            y_arr = y_train.values if hasattr(y_train, "values") else np.array(y_train)

            dataset = TimeSeriesDataset(X_arr, y_arr)
            dataloader = DataLoader(dataset, batch_size=batch_size, shuffle=False) # Preserve chronological ordering

            self.net.train()
            logger.info(f"Training {self.model_name} for {epochs} epochs on device: {self.device}")
            for epoch in range(epochs):
                total_loss = 0.0
                for batch_x, batch_y in dataloader:
                    batch_x = batch_x.to(self.device)
                    batch_y = batch_y.to(self.device).unsqueeze(1)
                    
                    self.optimizer.zero_grad()
                    preds = self.net(batch_x)
                    loss = self.criterion(preds, batch_y)
                    loss.backward()
                    self.optimizer.step()
                    total_loss += loss.item() * len(batch_x)

                avg_loss = total_loss / len(dataset)
                if (epoch + 1) % 5 == 0 or epoch == 0:
                    logger.info(f"Epoch {epoch+1}/{epochs} - Loss: {avg_loss:.4f}")

        def predict(self, X):
            self.net.eval()
            X_arr = X.values if hasattr(X, "values") else np.array(X)
            tensor_x = torch.tensor(X_arr, dtype=torch.float32).to(self.device)
            with torch.no_grad():
                preds = self.net(tensor_x).cpu().numpy().flatten()
            return np.clip(preds, 0.0, 500.0)

        def save(self, filepath: str):
            os.makedirs(os.path.dirname(filepath), exist_ok=True)
            torch.save({
                "state_dict": self.net.state_dict(),
                "input_size": self.input_size,
                "features": self.features,
                "version": self.version,
                "name": self.model_name
            }, filepath)
            logger.info(f"Saved {self.model_name} to {filepath}")

        @classmethod
        def load(cls, filepath: str):
            data = torch.load(filepath, map_location="cpu", weights_only=False)
            instance = cls(input_size=data["input_size"])
            instance.net.load_state_dict(data["state_dict"])
            instance.net.eval()
            instance.features = data["features"]
            instance.version = data.get("version", "aqi_lstm_v1.0")
            instance.model_name = data.get("name", "PyTorch_LSTM_AQI_Forecaster")
            return instance
else:
    class AQILSTMModel:
        def __init__(self, *args, **kwargs):
            raise ImportError("PyTorch is required for AQILSTMModel.")
