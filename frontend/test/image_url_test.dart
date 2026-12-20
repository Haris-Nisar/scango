import 'package:flutter_test/flutter_test.dart';
import 'package:scango/core/utils/image_url.dart';

void main() {
  test('upgrades public http image links to https', () {
    expect(secureImageUrl('http://api.example.com/uploads/products/a.png'),
        'https://api.example.com/uploads/products/a.png');
  });
  test('keeps https, local hosts and empty values', () {
    expect(secureImageUrl('https://x.com/a.png'), 'https://x.com/a.png');
    expect(secureImageUrl('http://10.0.2.2:5000/a.png'), 'http://10.0.2.2:5000/a.png');
    expect(secureImageUrl(null), '');
  });
}
