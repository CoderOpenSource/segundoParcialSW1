import 'package:flutter/material.dart';

class PizarraView extends StatelessWidget {
  const PizarraView({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Pizarra Flutter'),
      ),
      body: Stack(
        children: const [
          // Aquí luego agregaremos widgets como Positioned/Container/Text
        ],
      ),
    );
  }
}
