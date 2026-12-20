/// Android release builds block cleartext `http` images. Upgrade links that
/// point at a public host to `https`; leave local/LAN development hosts alone.
String secureImageUrl(String? url) {
  if (url == null || url.isEmpty) return '';
  final uri = Uri.tryParse(url);
  if (uri == null || uri.scheme != 'http') return url;
  final host = uri.host;
  final local = host == 'localhost' ||
      host == '10.0.2.2' ||
      host.startsWith('127.') ||
      host.startsWith('192.168.') ||
      host.startsWith('10.');
  return local ? url : uri.replace(scheme: 'https').toString();
}
