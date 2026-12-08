package app.nikolae.centrodemidia;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(PaginaOculta.class);
    super.onCreate(savedInstanceState);
  }
}
