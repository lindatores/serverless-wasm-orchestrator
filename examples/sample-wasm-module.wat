(module
  (memory (export "memory") 1) ; Export memory for host to interact (64KB)

  ;; Global variable for a simple allocator's current pointer
  (global $next_mem_ptr (mut i32) (i32.const 0))

  ;; Allocate function: returns a pointer to a block of memory of given size
  (func (export "allocate") (param $size i32) (result i32)
    (local $ptr i32)
    (set_local $ptr (global.get $next_mem_ptr))
    (global.set $next_mem_ptr (i32.add (get_local $ptr) (get_local $size)))
    (get_local $ptr)
  )

  ;; Deallocate function: no-op for this simple allocator
  (func (export "deallocate") (param $ptr i32) (param $size i32))

  ;; strlen function (helper) - determines length of a null-terminated string in Wasm memory
  (func $strlen (param $ptr i32) (result i32)
    (local $len i32)
    (set_local $len (i32.const 0))
    (loop $read_char
      (block $exit_loop
        (br_if $exit_loop
          (i32.eq (i32.load8_u (get_local $ptr)) (i32.const 0))
        )
        (set_local $ptr (i32.add (get_local $ptr) (i32.const 1)))
        (set_local $len (i32.add (get_local $len) (i32.const 1)))
        (br $read_char)
      )
    )
    (get_local $len)
  )

  ;; Process JSON data function
  ;; Takes a pointer and length to an input JSON string.
  ;; Returns a pointer to an output JSON string.
  (func (export "process_json_data") (param $input_ptr i32) (param $input_len i32) (result i32)
    ;; For this example, we'll ignore the input and just return a fixed JSON string.
    ;; In a real scenario, this would parse the input, modify it, and serialize it back.

    (local $output_msg_ptr i32)
    (local $output_msg_len i32)
    
    ;; Output: {"wasmProcessed":true}
    ;; This string has 23 characters.
    (set_local $output_msg_len (i32.const 23))
    ;; Allocate memory for the output string (+1 for null terminator)
    (set_local $output_msg_ptr (call $allocate (i32.add (get_local $output_msg_len) (i32.const 1))))

    ;; Write the string bytes to memory at $output_msg_ptr
    (i32.store8 (get_local $output_msg_ptr) (i32.const 123))    ; { (ASCII 123)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 1)) (i32.const 34)) ; " (ASCII 34)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 2)) (i32.const 119)) ; w (ASCII 119)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 3)) (i32.const 97))  ; a (ASCII 97)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 4)) (i32.const 115)) ; s (ASCII 115)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 5)) (i32.const 109)) ; m (ASCII 109)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 6)) (i32.const 80))  ; P (ASCII 80)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 7)) (i32.const 114)) ; r (ASCII 114)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 8)) (i32.const 111)) ; o (ASCII 111)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 9)) (i32.const 99))  ; c (ASCII 99)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 10)) (i32.const 101)) ; e (ASCII 101)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 11)) (i32.const 115)) ; s (ASCII 115)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 12)) (i32.const 115)) ; s (ASCII 115)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 13)) (i32.const 101)) ; e (ASCII 101)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 14)) (i32.const 100)) ; d (ASCII 100)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 15)) (i32.const 34)) ; " (ASCII 34)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 16)) (i32.const 58)) ; : (ASCII 58)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 17)) (i32.const 116)) ; t (ASCII 116)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 18)) (i32.const 114)) ; r (ASCII 114)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 19)) (i32.const 117)) ; u (ASCII 117)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 20)) (i32.const 101)) ; e (ASCII 101)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 21)) (i32.const 125)) ; } (ASCII 125)
    (i32.store8 (i32.add (get_local $output_msg_ptr) (i32.const 22)) (i32.const 0))  ; Null terminator

    (get_local $output_msg_ptr) ; Return pointer to the output string
  )

  ;; Function to get the length of the output string (assumes it's null-terminated)
  (func (export "get_output_len") (param $ptr i32) (result i32)
    (call $strlen (get_local $ptr))
  )
)
