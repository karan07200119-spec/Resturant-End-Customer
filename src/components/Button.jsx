export default function Button({ variant = 'primary', size = 'md', icon: Icon, loading, block, children, className = '', type = 'button', ...props }) {
  return (
    <button type={type} className={`btn btn--${variant} btn--${size} ${block ? 'btn--block' : ''} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading ? <span className="spinner" /> : Icon && <Icon size={size === 'lg' ? 20 : 18} />}
      {children}
    </button>
  );
}
