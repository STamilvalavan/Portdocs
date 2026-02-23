import * as React from "react"

const Select = ({ value, onValueChange, children }) => {
  return (
    <div className="relative">
      {React.Children.map(children, child => {
        if (child.type === SelectTrigger) {
          return React.cloneElement(child, { value, onValueChange });
        }
        if (child.type === SelectContent) {
          return React.cloneElement(child, { value, onValueChange });
        }
        return child;
      })}
    </div>
  );
};

const SelectTrigger = React.forwardRef(({ className = "", children, value, onValueChange, ...props }, ref) => {
  const [isOpen, setIsOpen] = React.useState(false);
  
  return (
    <>
      <button
        ref={ref}
        type="button"
        className={`flex h-10 w-full items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
        onClick={() => setIsOpen(!isOpen)}
        {...props}
      >
        {children}
      </button>
    </>
  );
});
SelectTrigger.displayName = "SelectTrigger"

const SelectValue = ({ placeholder = "Select..." }) => {
  return <span>{placeholder}</span>;
};

const SelectContent = React.forwardRef(({ className = "", children, value, onValueChange, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={`absolute z-50 mt-1 max-h-96 w-full overflow-auto rounded-md border bg-white text-gray-950 shadow-md ${className}`}
      {...props}
    >
      {React.Children.map(children, child => {
        if (child.type === SelectItem) {
          return React.cloneElement(child, { 
            selected: child.props.value === value,
            onSelect: () => {
              onValueChange && onValueChange(child.props.value);
            }
          });
        }
        return child;
      })}
    </div>
  );
});
SelectContent.displayName = "SelectContent"

const SelectItem = React.forwardRef(({ className = "", children, value, selected, onSelect, ...props }, ref) => (
  <div
    ref={ref}
    className={`relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none hover:bg-gray-100 focus:bg-gray-100 ${selected ? 'bg-gray-100' : ''} ${className}`}
    onClick={onSelect}
    {...props}
  >
    {children}
  </div>
));
SelectItem.displayName = "SelectItem"

export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue }
